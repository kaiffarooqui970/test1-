package com.pfims.finance.dto.response;

import java.math.BigDecimal;
import java.util.Map;

public record PortfolioOverviewResponse(
        BigDecimal totalInvested,
        BigDecimal totalCurrentValue,
        BigDecimal totalGainLoss,
        BigDecimal totalGainLossPercent,
        // String keys so Jackson always serialises enum names, not ordinals
        Map<String, BigDecimal> allocationByType,
        Map<String, Long> investmentCountByType,
        BigDecimal monthlyNetCashFlow
) {}
