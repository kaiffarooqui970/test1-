package com.pfims.finance.dto.response;

import com.pfims.finance.domain.enums.Frequency;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record IncomeSourceResponse(
        UUID id,
        String sourceName,
        BigDecimal amount,
        Frequency frequency,
        BigDecimal monthlyEquivalent,
        LocalDate startDate,
        LocalDate endDate,
        OffsetDateTime createdAt
) {}
