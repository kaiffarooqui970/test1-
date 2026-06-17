package com.pfims.finance.service;

import com.pfims.finance.domain.entity.Investment;
import com.pfims.finance.dto.request.InvestmentRequest;
import com.pfims.finance.dto.response.InvestmentResponse;
import com.pfims.finance.exception.ResourceNotFoundException;
import com.pfims.finance.repository.InvestmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

import com.pfims.finance.domain.enums.AssetType;

@Service
@Transactional
public class InvestmentService {

    private final InvestmentRepository repository;

    public InvestmentService(InvestmentRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<InvestmentResponse> list(UUID userId, AssetType type) {
        List<Investment> investments = type != null
                ? repository.findByUserIdAndAssetTypeAndDeletedFalse(userId, type)
                : repository.findByUserIdAndDeletedFalse(userId);
        return investments.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public InvestmentResponse getById(UUID userId, UUID id) {
        return toResponse(findOwned(userId, id));
    }

    public InvestmentResponse create(UUID userId, InvestmentRequest body) {
        Investment inv = new Investment();
        inv.setUserId(userId);
        applyFields(inv, body);
        inv.setCurrentValue(body.amountInvested()); // snapshot = purchase amount initially
        return toResponse(repository.save(inv));
    }

    public InvestmentResponse update(UUID userId, UUID id, InvestmentRequest body) {
        Investment inv = findOwned(userId, id);
        applyFields(inv, body);
        // Recompute stored snapshot on explicit update
        inv.setCurrentValue(
                RetirementCalculator.computeCurrentInvestmentValue(
                        body.amountInvested(), body.expectedReturnRate(), body.purchaseDate()));
        return toResponse(repository.save(inv));
    }

    public void delete(UUID userId, UUID id) {
        Investment inv = findOwned(userId, id);
        inv.setDeleted(true);
        repository.save(inv);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private Investment findOwned(UUID userId, UUID id) {
        return repository.findByIdAndUserIdAndDeletedFalse(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Investment not found: " + id));
    }

    private void applyFields(Investment inv, InvestmentRequest body) {
        inv.setAssetName(body.assetName());
        inv.setAssetType(body.assetType());
        inv.setAmountInvested(body.amountInvested());
        inv.setPurchaseDate(body.purchaseDate());
        inv.setExpectedReturnRate(body.expectedReturnRate());
        inv.setActualReturnRate(body.actualReturnRate());
        inv.setNotes(body.notes());
    }

    public InvestmentResponse toResponse(Investment inv) {
        BigDecimal currentValue = RetirementCalculator.computeCurrentInvestmentValue(
                inv.getAmountInvested(), inv.getExpectedReturnRate(), inv.getPurchaseDate());
        BigDecimal gainLoss = currentValue.subtract(inv.getAmountInvested());
        BigDecimal gainLossPct = inv.getAmountInvested().compareTo(BigDecimal.ZERO) > 0
                ? gainLoss.divide(inv.getAmountInvested(), MathContext.DECIMAL128)
                        .multiply(BigDecimal.valueOf(100)).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return new InvestmentResponse(
                inv.getId(),
                inv.getAssetName(),
                inv.getAssetType(),
                inv.getAmountInvested(),
                inv.getPurchaseDate(),
                inv.getExpectedReturnRate(),
                inv.getActualReturnRate(),
                currentValue,
                gainLoss.setScale(2, RoundingMode.HALF_UP),
                gainLossPct,
                inv.getNotes(),
                inv.getCreatedAt(),
                inv.getUpdatedAt());
    }
}
