package com.pfims.finance.service;

import com.pfims.finance.domain.entity.IncomeSource;
import com.pfims.finance.domain.enums.Frequency;
import com.pfims.finance.dto.request.IncomeSourceRequest;
import com.pfims.finance.dto.response.IncomeSourceResponse;
import com.pfims.finance.exception.ResourceNotFoundException;
import com.pfims.finance.repository.IncomeSourceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class IncomeSourceService {

    private final IncomeSourceRepository repository;

    public IncomeSourceService(IncomeSourceRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<IncomeSourceResponse> list(UUID userId) {
        return repository.findByUserId(userId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public IncomeSourceResponse getById(UUID userId, UUID id) {
        return toResponse(findOwned(userId, id));
    }

    public IncomeSourceResponse create(UUID userId, IncomeSourceRequest body) {
        IncomeSource entity = new IncomeSource();
        entity.setUserId(userId);
        applyFields(entity, body);
        return toResponse(repository.save(entity));
    }

    public IncomeSourceResponse update(UUID userId, UUID id, IncomeSourceRequest body) {
        IncomeSource entity = findOwned(userId, id);
        applyFields(entity, body);
        return toResponse(repository.save(entity));
    }

    public void delete(UUID userId, UUID id) {
        repository.delete(findOwned(userId, id));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private IncomeSource findOwned(UUID userId, UUID id) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Income source not found: " + id));
    }

    private void applyFields(IncomeSource entity, IncomeSourceRequest body) {
        entity.setSourceName(body.sourceName());
        entity.setAmount(body.amount());
        entity.setFrequency(body.frequency());
        entity.setStartDate(body.startDate());
        entity.setEndDate(body.endDate());
    }

    public IncomeSourceResponse toResponse(IncomeSource entity) {
        return new IncomeSourceResponse(
                entity.getId(),
                entity.getSourceName(),
                entity.getAmount(),
                entity.getFrequency(),
                toMonthlyEquivalent(entity.getAmount(), entity.getFrequency()),
                entity.getStartDate(),
                entity.getEndDate(),
                entity.getCreatedAt());
    }

    public static BigDecimal toMonthlyEquivalent(BigDecimal amount, Frequency frequency) {
        MathContext mc = MathContext.DECIMAL128;
        return switch (frequency) {
            case MONTHLY  -> amount;
            case WEEKLY   -> amount.multiply(BigDecimal.valueOf(52), mc)
                                   .divide(BigDecimal.valueOf(12), mc)
                                   .setScale(2, RoundingMode.HALF_UP);
            case ANNUAL   -> amount.divide(BigDecimal.valueOf(12), mc)
                                   .setScale(2, RoundingMode.HALF_UP);
            case ONE_TIME -> BigDecimal.ZERO;
        };
    }
}
