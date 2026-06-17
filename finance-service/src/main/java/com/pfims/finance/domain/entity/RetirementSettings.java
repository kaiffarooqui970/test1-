package com.pfims.finance.domain.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "retirement_settings")
public class RetirementSettings {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(columnDefinition = "uuid", updatable = false, nullable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "retirement_age", nullable = false)
    private int retirementAge = 67;

    @Column(name = "monthly_contribution", nullable = false, precision = 12, scale = 4)
    private BigDecimal monthlyContribution = BigDecimal.ZERO;

    @Column(name = "expected_annual_return", nullable = false, precision = 6, scale = 4)
    private BigDecimal expectedAnnualReturn = new BigDecimal("0.0700");

    @Column(name = "expected_inflation_rate", nullable = false, precision = 6, scale = 4)
    private BigDecimal expectedInflationRate = new BigDecimal("0.0300");

    @Column(name = "updated_at", nullable = false,
            columnDefinition = "TIMESTAMP WITH TIME ZONE")
    private OffsetDateTime updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = OffsetDateTime.now();
    }

    // ── Getters & setters ────────────────────────────────────────────────────

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public int getRetirementAge() { return retirementAge; }
    public void setRetirementAge(int retirementAge) { this.retirementAge = retirementAge; }
    public BigDecimal getMonthlyContribution() { return monthlyContribution; }
    public void setMonthlyContribution(BigDecimal monthlyContribution) { this.monthlyContribution = monthlyContribution; }
    public BigDecimal getExpectedAnnualReturn() { return expectedAnnualReturn; }
    public void setExpectedAnnualReturn(BigDecimal expectedAnnualReturn) { this.expectedAnnualReturn = expectedAnnualReturn; }
    public BigDecimal getExpectedInflationRate() { return expectedInflationRate; }
    public void setExpectedInflationRate(BigDecimal expectedInflationRate) { this.expectedInflationRate = expectedInflationRate; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
