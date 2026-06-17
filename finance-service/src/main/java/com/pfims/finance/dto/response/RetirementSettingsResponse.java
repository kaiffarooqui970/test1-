package com.pfims.finance.dto.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record RetirementSettingsResponse(
        UUID id,
        int retirementAge,
        BigDecimal monthlyContribution,
        BigDecimal expectedAnnualReturn,
        BigDecimal expectedInflationRate,
        OffsetDateTime updatedAt
) {}
