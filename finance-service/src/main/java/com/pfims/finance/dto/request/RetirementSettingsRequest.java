package com.pfims.finance.dto.request;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record RetirementSettingsRequest(
        @NotNull
        @Min(value = 55, message = "Retirement age must be at least 55")
        @Max(value = 85, message = "Retirement age must be at most 85")
        Integer retirementAge,

        @NotNull
        @DecimalMin(value = "0", message = "Monthly contribution cannot be negative")
        BigDecimal monthlyContribution,

        @NotNull
        @DecimalMin(value = "0", message = "Return rate cannot be negative")
        @DecimalMax(value = "1", message = "Return rate cannot exceed 100%")
        BigDecimal expectedAnnualReturn,

        @NotNull
        @DecimalMin(value = "0", message = "Inflation rate cannot be negative")
        @DecimalMax(value = "1", message = "Inflation rate cannot exceed 100%")
        BigDecimal expectedInflationRate
) {}
