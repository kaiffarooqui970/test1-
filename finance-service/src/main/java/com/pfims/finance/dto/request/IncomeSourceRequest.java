package com.pfims.finance.dto.request;

import com.pfims.finance.domain.enums.Frequency;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.LocalDate;

public record IncomeSourceRequest(
        @NotBlank(message = "Source name is required")
        String sourceName,

        @NotNull(message = "Amount is required")
        @Positive(message = "Amount must be positive")
        BigDecimal amount,

        @NotNull(message = "Frequency is required")
        Frequency frequency,

        @NotNull(message = "Start date is required")
        LocalDate startDate,

        // Null while the source is still active
        LocalDate endDate
) {}
