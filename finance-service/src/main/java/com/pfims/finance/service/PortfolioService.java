package com.pfims.finance.service;

import com.pfims.finance.domain.entity.Expenditure;
import com.pfims.finance.domain.entity.IncomeSource;
import com.pfims.finance.domain.entity.Investment;
import com.pfims.finance.domain.entity.RetirementSettings;
import com.pfims.finance.dto.request.RetirementSettingsRequest;
import com.pfims.finance.dto.response.PortfolioOverviewResponse;
import com.pfims.finance.dto.response.RetirementProjectionResponse;
import com.pfims.finance.dto.response.RetirementSettingsResponse;
import com.pfims.finance.repository.ExpenditureRepository;
import com.pfims.finance.repository.IncomeSourceRepository;
import com.pfims.finance.repository.InvestmentRepository;
import com.pfims.finance.repository.RetirementSettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Period;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class PortfolioService {

    private final InvestmentRepository investmentRepo;
    private final IncomeSourceRepository incomeRepo;
    private final ExpenditureRepository expenditureRepo;
    private final RetirementSettingsRepository settingsRepo;

    public PortfolioService(InvestmentRepository investmentRepo,
                            IncomeSourceRepository incomeRepo,
                            ExpenditureRepository expenditureRepo,
                            RetirementSettingsRepository settingsRepo) {
        this.investmentRepo = investmentRepo;
        this.incomeRepo = incomeRepo;
        this.expenditureRepo = expenditureRepo;
        this.settingsRepo = settingsRepo;
    }

    public PortfolioOverviewResponse getOverview(UUID userId) {
        List<Investment> investments = investmentRepo.findByUserIdAndDeletedFalse(userId);
        List<IncomeSource> incomeSources = incomeRepo.findByUserId(userId);
        List<Expenditure> expenditures = expenditureRepo.findByUserId(userId);

        BigDecimal totalInvested = investments.stream()
                .map(Investment::getAmountInvested)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalCurrentValue = investments.stream()
                .map(inv -> RetirementCalculator.computeCurrentInvestmentValue(
                        inv.getAmountInvested(), inv.getExpectedReturnRate(), inv.getPurchaseDate()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalGainLoss = totalCurrentValue.subtract(totalInvested);

        BigDecimal totalGainLossPct = totalInvested.compareTo(BigDecimal.ZERO) > 0
                ? totalGainLoss.divide(totalInvested, MathContext.DECIMAL128)
                        .multiply(BigDecimal.valueOf(100)).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        // Asset allocation — String keys so JSON uses enum names, never ordinals
        Map<String, BigDecimal> allocationByType = investments.stream()
                .collect(Collectors.groupingBy(
                        inv -> inv.getAssetType().name(),
                        Collectors.reducing(BigDecimal.ZERO,
                                inv -> RetirementCalculator.computeCurrentInvestmentValue(
                                        inv.getAmountInvested(), inv.getExpectedReturnRate(), inv.getPurchaseDate()),
                                BigDecimal::add)));

        Map<String, Long> countByType = investments.stream()
                .collect(Collectors.groupingBy(inv -> inv.getAssetType().name(), Collectors.counting()));

        // Monthly net cash flow
        BigDecimal monthlyIncome = incomeSources.stream()
                .filter(s -> s.getEndDate() == null || s.getEndDate().isAfter(LocalDate.now()))
                .map(s -> IncomeSourceService.toMonthlyEquivalent(s.getAmount(), s.getFrequency()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        YearMonth currentMonth = YearMonth.now();
        BigDecimal monthlyExpenditure = expenditures.stream()
                .filter(e -> e.isRecurring() || YearMonth.from(e.getDate()).equals(currentMonth))
                .map(this::toMonthlyExpenditureAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new PortfolioOverviewResponse(
                totalInvested.setScale(2, RoundingMode.HALF_UP),
                totalCurrentValue.setScale(2, RoundingMode.HALF_UP),
                totalGainLoss.setScale(2, RoundingMode.HALF_UP),
                totalGainLossPct,
                allocationByType,
                countByType,
                monthlyIncome.subtract(monthlyExpenditure).setScale(2, RoundingMode.HALF_UP));
    }

    public RetirementProjectionResponse getRetirementProjection(UUID userId, LocalDate dateOfBirth) {
        List<Investment> investments = investmentRepo.findByUserIdAndDeletedFalse(userId);

        BigDecimal currentPortfolioValue = investments.stream()
                .map(inv -> RetirementCalculator.computeCurrentInvestmentValue(
                        inv.getAmountInvested(), inv.getExpectedReturnRate(), inv.getPurchaseDate()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        RetirementSettings settings = settingsRepo.findByUserId(userId)
                .orElseGet(() -> createDefaultSettings(userId));

        int currentAge = Period.between(dateOfBirth, LocalDate.now()).getYears();
        int yearsRemaining = Math.max(0, settings.getRetirementAge() - currentAge);

        BigDecimal nominalFV = RetirementCalculator.computeNominalFutureValue(
                currentPortfolioValue,
                settings.getMonthlyContribution(),
                settings.getExpectedAnnualReturn(),
                yearsRemaining);

        BigDecimal realFV = RetirementCalculator.adjustForInflation(
                nominalFV,
                settings.getExpectedInflationRate(),
                yearsRemaining);

        return new RetirementProjectionResponse(
                currentAge,
                settings.getRetirementAge(),
                yearsRemaining,
                currentPortfolioValue.setScale(2, RoundingMode.HALF_UP),
                settings.getMonthlyContribution(),
                settings.getExpectedAnnualReturn(),
                settings.getExpectedInflationRate(),
                nominalFV,
                realFV);
    }

    public RetirementSettingsResponse getSettings(UUID userId) {
        RetirementSettings s = settingsRepo.findByUserId(userId)
                .orElseGet(() -> createDefaultSettings(userId));
        return toSettingsResponse(s);
    }

    @Transactional
    public RetirementSettingsResponse updateSettings(UUID userId, RetirementSettingsRequest body) {
        RetirementSettings s = settingsRepo.findByUserId(userId)
                .orElseGet(() -> {
                    RetirementSettings fresh = new RetirementSettings();
                    fresh.setUserId(userId);
                    return fresh;
                });
        s.setRetirementAge(body.retirementAge());
        s.setMonthlyContribution(body.monthlyContribution());
        s.setExpectedAnnualReturn(body.expectedAnnualReturn());
        s.setExpectedInflationRate(body.expectedInflationRate());
        return toSettingsResponse(settingsRepo.save(s));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    @Transactional
    private RetirementSettings createDefaultSettings(UUID userId) {
        RetirementSettings defaults = new RetirementSettings();
        defaults.setUserId(userId);
        return settingsRepo.save(defaults);
    }

    private BigDecimal toMonthlyExpenditureAmount(Expenditure e) {
        if (!e.isRecurring()) {
            return e.getAmount(); // one-off in the current month
        }
        return IncomeSourceService.toMonthlyEquivalent(e.getAmount(), e.getFrequency());
    }

    private RetirementSettingsResponse toSettingsResponse(RetirementSettings s) {
        return new RetirementSettingsResponse(
                s.getId(),
                s.getRetirementAge(),
                s.getMonthlyContribution(),
                s.getExpectedAnnualReturn(),
                s.getExpectedInflationRate(),
                s.getUpdatedAt());
    }
}
