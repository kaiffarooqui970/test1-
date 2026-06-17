package com.pfims.finance.dto.response;

import com.pfims.finance.domain.enums.Frequency;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record ExpenditureResponse(
        UUID id,
        String category,
        String description,
        BigDecimal amount,
        LocalDate date,
        boolean recurring,
        Frequency frequency,
        OffsetDateTime createdAt
) {}
