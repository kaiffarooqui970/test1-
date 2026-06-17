package com.pfims.finance.dto.request;

import com.pfims.finance.domain.enums.AssetType;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record InvestmentRequest(
        @NotBlank(message = "Asset name is required")
        String assetName,

        @NotNull(message = "Asset type is required")
        AssetType assetType,

        @NotNull(message = "Amount invested is required")
        @Positive(message = "Amount invested must be positive")
        BigDecimal amountInvested,

        @NotNull(message = "Purchase date is required")
        @PastOrPresent(message = "Purchase date cannot be in the future")
        LocalDate purchaseDate,

        @NotNull(message = "Expected return rate is required")
        @DecimalMin(value = "0", message = "Return rate cannot be negative")
        @DecimalMax(value = "5", message = "Return rate cannot exceed 500%")
        BigDecimal expectedReturnRate,

        // Null until the position is closed
        @DecimalMin(value = "0", message = "Actual return rate cannot be negative")
        @DecimalMax(value = "5", message = "Actual return rate cannot exceed 500%")
        BigDecimal actualReturnRate,

        String notes
) {}
