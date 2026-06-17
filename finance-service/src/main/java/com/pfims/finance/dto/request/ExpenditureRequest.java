package com.pfims.finance.dto.request;

import com.pfims.finance.domain.enums.Frequency;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ExpenditureRequest(
        @NotBlank(message = "Category is required")
        String category,

        String description,

        @NotNull(message = "Amount is required")
        @Positive(message = "Amount must be positive")
        BigDecimal amount,

        @NotNull(message = "Date is required")
        LocalDate date,

        boolean recurring,

        // Required when recurring=true; must be null when recurring=false
        Frequency frequency
) {}
