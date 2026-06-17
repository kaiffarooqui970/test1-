package com.pfims.finance.dto.response;

import java.math.BigDecimal;

/**
 * Result of the compound-interest retirement projection.
 *
 * Formula (monthly compounding throughout):
 *   r_m  = annualReturn / 12
 *   N    = yearsRemaining * 12   (total months)
 *   FV   = currentPortfolioValue * (1 + r_m)^N
 *        + monthlyContribution * [((1 + r_m)^N - 1) / r_m]
 *   Real = FV / (1 + inflationRate)^yearsRemaining
 */
public record RetirementProjectionResponse(
        int currentAge,
        int retirementAge,
        int yearsRemaining,
        BigDecimal currentPortfolioValue,
        BigDecimal monthlyContribution,
        BigDecimal expectedAnnualReturn,
        BigDecimal inflationRate,
        BigDecimal nominalFutureValue,
        BigDecimal realFutureValue
) {}
