package com.pfims.finance.service;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Pure-function retirement and investment-value mathematics.
 *
 * All intermediate calculations use MathContext.DECIMAL128 (34 significant
 * digits) to prevent accumulated rounding error over 40-year projections.
 * Results are rounded to 2 decimal places only at the final return step.
 *
 * Retirement formula (monthly compounding):
 *   r_m  = annualReturnRate / 12
 *   N    = yearsToRetirement * 12
 *   FV   = P * (1 + r_m)^N  +  PMT * [((1 + r_m)^N - 1) / r_m]
 *
 * Inflation adjustment (purchasing power in today's money):
 *   Real = FV / (1 + inflationRate)^yearsToRetirement
 *
 * Investment current value (monthly compounding from purchase date):
 *   V = amountInvested * (1 + r_m)^monthsSincePurchase
 */
public final class RetirementCalculator {

    private static final MathContext MC = MathContext.DECIMAL128;

    private RetirementCalculator() {}

    /**
     * Nominal future value of a portfolio with periodic contributions.
     *
     * @param currentPortfolioValue P — sum of current values of all holdings
     * @param monthlyContribution   PMT — fixed monthly addition to the portfolio
     * @param annualReturnRate      r — expected annual return (e.g. 0.07 = 7%)
     * @param yearsToRetirement     n — years remaining until retirement
     * @return nominal future value rounded to 2 decimal places
     */
    public static BigDecimal computeNominalFutureValue(
            BigDecimal currentPortfolioValue,
            BigDecimal monthlyContribution,
            BigDecimal annualReturnRate,
            int yearsToRetirement) {

        if (yearsToRetirement <= 0) {
            return currentPortfolioValue.setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal rMonthly = annualReturnRate.divide(BigDecimal.valueOf(12), MC);
        int totalMonths = yearsToRetirement * 12;

        // (1 + r_m)^N
        BigDecimal growthFactor = BigDecimal.ONE.add(rMonthly).pow(totalMonths, MC);

        // FV of the existing portfolio
        BigDecimal portfolioFV = currentPortfolioValue.multiply(growthFactor, MC);

        // FV of contributions — handle zero-rate edge case to avoid division by zero
        BigDecimal contributionFV;
        if (rMonthly.compareTo(BigDecimal.ZERO) == 0) {
            contributionFV = monthlyContribution.multiply(BigDecimal.valueOf(totalMonths), MC);
        } else {
            contributionFV = monthlyContribution.multiply(
                    growthFactor.subtract(BigDecimal.ONE).divide(rMonthly, MC), MC);
        }

        return portfolioFV.add(contributionFV).setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Deflate a nominal future value into today's purchasing power.
     *
     * @param nominalFutureValue     the result of {@link #computeNominalFutureValue}
     * @param annualInflationRate    expected annual inflation (e.g. 0.03 = 3%)
     * @param years                  projection horizon in years
     * @return inflation-adjusted value rounded to 2 decimal places
     */
    public static BigDecimal adjustForInflation(
            BigDecimal nominalFutureValue,
            BigDecimal annualInflationRate,
            int years) {

        if (years <= 0 || annualInflationRate.compareTo(BigDecimal.ZERO) == 0) {
            return nominalFutureValue.setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal inflationFactor = BigDecimal.ONE.add(annualInflationRate).pow(years, MC);
        return nominalFutureValue.divide(inflationFactor, MC).setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Theoretical current market value of a single investment, using monthly
     * compounding from the original purchase date to today.
     *
     * @param amountInvested   original capital deployed
     * @param annualReturnRate expected annual return rate
     * @param purchaseDate     date the investment was made
     * @return current theoretical value rounded to 2 decimal places
     */
    public static BigDecimal computeCurrentInvestmentValue(
            BigDecimal amountInvested,
            BigDecimal annualReturnRate,
            LocalDate purchaseDate) {

        long months = ChronoUnit.MONTHS.between(purchaseDate, LocalDate.now());
        if (months <= 0) {
            return amountInvested.setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal rMonthly = annualReturnRate.divide(BigDecimal.valueOf(12), MC);
        BigDecimal growthFactor = BigDecimal.ONE.add(rMonthly).pow((int) months, MC);
        return amountInvested.multiply(growthFactor, MC).setScale(2, RoundingMode.HALF_UP);
    }
}
