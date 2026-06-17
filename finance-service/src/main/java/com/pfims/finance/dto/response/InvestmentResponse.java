package com.pfims.finance.dto.response;

import com.pfims.finance.domain.enums.AssetType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record InvestmentResponse(
        UUID id,
        String assetName,
        AssetType assetType,
        BigDecimal amountInvested,
        LocalDate purchaseDate,
        BigDecimal expectedReturnRate,
        BigDecimal actualReturnRate,
        BigDecimal currentValue,
        BigDecimal gainLossAbsolute,
        BigDecimal gainLossPercent,
        String notes,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {}
