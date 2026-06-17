package com.pfims.finance.service;

import com.pfims.finance.domain.entity.Expenditure;
import com.pfims.finance.dto.request.ExpenditureRequest;
import com.pfims.finance.dto.response.ExpenditureResponse;
import com.pfims.finance.exception.ResourceNotFoundException;
import com.pfims.finance.repository.ExpenditureRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class ExpenditureService {

    private final ExpenditureRepository repository;

    public ExpenditureService(ExpenditureRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ExpenditureResponse> list(UUID userId) {
        return repository.findByUserId(userId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ExpenditureResponse getById(UUID userId, UUID id) {
        return toResponse(findOwned(userId, id));
    }

    public ExpenditureResponse create(UUID userId, ExpenditureRequest body) {
        validateFrequencyConsistency(body);
        Expenditure entity = new Expenditure();
        entity.setUserId(userId);
        applyFields(entity, body);
        return toResponse(repository.save(entity));
    }

    public ExpenditureResponse update(UUID userId, UUID id, ExpenditureRequest body) {
        validateFrequencyConsistency(body);
        Expenditure entity = findOwned(userId, id);
        applyFields(entity, body);
        return toResponse(repository.save(entity));
    }

    public void delete(UUID userId, UUID id) {
        repository.delete(findOwned(userId, id));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private Expenditure findOwned(UUID userId, UUID id) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Expenditure not found: " + id));
    }

    private void validateFrequencyConsistency(ExpenditureRequest body) {
        if (body.recurring() && body.frequency() == null) {
            throw new IllegalArgumentException("frequency is required when recurring=true");
        }
        if (!body.recurring() && body.frequency() != null) {
            throw new IllegalArgumentException("frequency must be null when recurring=false");
        }
    }

    private void applyFields(Expenditure entity, ExpenditureRequest body) {
        entity.setCategory(body.category());
        entity.setDescription(body.description());
        entity.setAmount(body.amount());
        entity.setDate(body.date());
        entity.setRecurring(body.recurring());
        entity.setFrequency(body.frequency());
    }

    public ExpenditureResponse toResponse(Expenditure entity) {
        return new ExpenditureResponse(
                entity.getId(),
                entity.getCategory(),
                entity.getDescription(),
                entity.getAmount(),
                entity.getDate(),
                entity.isRecurring(),
                entity.getFrequency(),
                entity.getCreatedAt());
    }
}
