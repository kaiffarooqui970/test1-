package com.pfims.finance.service;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Pure unit tests for RetirementCalculator — no Spring context, no database.
 * All values are verified mathematically so any change to the formula
 * immediately breaks at least one test.
 */
class RetirementCalculatorTest {

    // ── computeNominalFutureValue ─────────────────────────────────────────────

    @Test
    void nominalFV_zeroReturn_equalsPortfolioPlusContributions() {
        // P=10000, PMT=500/month, r=0%, n=10 years → 10000 + 500*120 = 70000
        BigDecimal fv = RetirementCalculator.computeNominalFutureValue(
                new BigDecimal("10000"),
                new BigDecimal("500"),
                BigDecimal.ZERO,
                10);
        assertEquals(new BigDecimal("70000.00"), fv);
    }

    @Test
    void nominalFV_withPositiveReturn_exceedsSimpleSum() {
        BigDecimal p   = new BigDecimal("10000");
        BigDecimal pmt = new BigDecimal("500");
        BigDecimal r   = new BigDecimal("0.07");
        int years = 30;

        BigDecimal fv = RetirementCalculator.computeNominalFutureValue(p, pmt, r, years);
        BigDecimal simpleSum = p.add(pmt.multiply(BigDecimal.valueOf(years * 12L)));

        // Compound growth must strictly exceed a simple sum
        assertTrue(fv.compareTo(simpleSum) > 0,
                "Compound FV " + fv + " should exceed simple sum " + simpleSum);
    }

    @Test
    void nominalFV_zeroYears_returnsCurrentValue() {
        BigDecimal p = new BigDecimal("50000.00");
        BigDecimal fv = RetirementCalculator.computeNominalFutureValue(
                p, new BigDecimal("500"), new BigDecimal("0.07"), 0);
        assertEquals(p, fv);
    }

    @Test
    void nominalFV_noContributions_onlyPortfolioGrows() {
        // P=10000, PMT=0, r=12% annual, n=10 years
        // r_m=0.01, N=120, FV ≈ 10000 * (1.01)^120 ≈ 33003
        BigDecimal fv = RetirementCalculator.computeNominalFutureValue(
                new BigDecimal("10000"),
                BigDecimal.ZERO,
                new BigDecimal("0.12"),
                10);
        // Must be substantially larger than the initial amount
        assertTrue(fv.compareTo(new BigDecimal("30000")) > 0);
        assertTrue(fv.compareTo(new BigDecimal("40000")) < 0);
    }

    @Test
    void nominalFV_higherReturn_producesHigherFV() {
        BigDecimal p   = new BigDecimal("10000");
        BigDecimal pmt = new BigDecimal("500");
        int years = 20;

        BigDecimal fvLow  = RetirementCalculator.computeNominalFutureValue(p, pmt, new BigDecimal("0.04"), years);
        BigDecimal fvHigh = RetirementCalculator.computeNominalFutureValue(p, pmt, new BigDecimal("0.10"), years);

        assertTrue(fvHigh.compareTo(fvLow) > 0,
                "Higher return rate must produce higher FV");
    }

    @Test
    void nominalFV_longerHorizon_producesHigherFV() {
        BigDecimal p   = new BigDecimal("10000");
        BigDecimal pmt = new BigDecimal("500");
        BigDecimal r   = new BigDecimal("0.07");

        BigDecimal fv20 = RetirementCalculator.computeNominalFutureValue(p, pmt, r, 20);
        BigDecimal fv30 = RetirementCalculator.computeNominalFutureValue(p, pmt, r, 30);

        assertTrue(fv30.compareTo(fv20) > 0);
    }

    // ── adjustForInflation ────────────────────────────────────────────────────

    @Test
    void inflation_reducesNominalValue() {
        BigDecimal nominal    = new BigDecimal("500000");
        BigDecimal realValue  = RetirementCalculator.adjustForInflation(nominal, new BigDecimal("0.03"), 30);
        assertTrue(realValue.compareTo(nominal) < 0,
                "Real value must be less than nominal when inflation > 0");
    }

    @Test
    void inflation_zeroRate_returnsNominal() {
        BigDecimal nominal = new BigDecimal("500000");
        BigDecimal real    = RetirementCalculator.adjustForInflation(nominal, BigDecimal.ZERO, 30);
        assertEquals(new BigDecimal("500000.00"), real);
    }

    @Test
    void inflation_higherRate_producesLowerRealValue() {
        BigDecimal nominal = new BigDecimal("500000");
        BigDecimal realLow  = RetirementCalculator.adjustForInflation(nominal, new BigDecimal("0.02"), 30);
        BigDecimal realHigh = RetirementCalculator.adjustForInflation(nominal, new BigDecimal("0.05"), 30);
        assertTrue(realHigh.compareTo(realLow) < 0);
    }

    @Test
    void inflation_zeroYears_returnsNominal() {
        BigDecimal nominal = new BigDecimal("500000");
        BigDecimal real    = RetirementCalculator.adjustForInflation(nominal, new BigDecimal("0.03"), 0);
        assertEquals(new BigDecimal("500000.00"), real);
    }

    // ── computeCurrentInvestmentValue ─────────────────────────────────────────

    @Test
    void currentValue_todayPurchase_returnsAmountInvested() {
        BigDecimal amount = new BigDecimal("5000.00");
        BigDecimal value  = RetirementCalculator.computeCurrentInvestmentValue(
                amount, new BigDecimal("0.07"), LocalDate.now());
        assertEquals(amount, value);
    }

    @Test
    void currentValue_futurePurchase_returnsAmountInvested() {
        // purchase_date in the future → months <= 0 → return original amount
        BigDecimal amount = new BigDecimal("5000.00");
        BigDecimal value  = RetirementCalculator.computeCurrentInvestmentValue(
                amount, new BigDecimal("0.07"), LocalDate.now().plusMonths(3));
        assertEquals(amount, value);
    }

    @Test
    void currentValue_pastPurchase_exceedsOriginalAmount() {
        BigDecimal amount = new BigDecimal("10000");
        BigDecimal value  = RetirementCalculator.computeCurrentInvestmentValue(
                amount, new BigDecimal("0.07"), LocalDate.now().minusYears(5));
        assertTrue(value.compareTo(amount) > 0,
                "Value after 5 years at 7% must exceed original investment");
    }

    @Test
    void currentValue_zeroReturn_returnsAmountInvested() {
        BigDecimal amount = new BigDecimal("10000.00");
        BigDecimal value  = RetirementCalculator.computeCurrentInvestmentValue(
                amount, BigDecimal.ZERO, LocalDate.now().minusYears(3));
        assertEquals(amount, value);
    }
}
