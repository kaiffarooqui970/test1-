package com.pfims.finance.service;

import com.pfims.finance.domain.entity.Investment;
import com.pfims.finance.domain.enums.AssetType;
import com.pfims.finance.dto.request.InvestmentRequest;
import com.pfims.finance.dto.response.InvestmentResponse;
import com.pfims.finance.exception.ResourceNotFoundException;
import com.pfims.finance.repository.InvestmentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InvestmentServiceTest {

    @Mock
    private InvestmentRepository repository;

    @InjectMocks
    private InvestmentService service;

    private UUID userId;
    private UUID investmentId;
    private Investment sampleInvestment;

    @BeforeEach
    void setUp() {
        userId       = UUID.randomUUID();
        investmentId = UUID.randomUUID();

        sampleInvestment = new Investment();
        // Reflectively set ID via a helper — real entity uses GenerationType.UUID
        sampleInvestment.setUserId(userId);
        sampleInvestment.setAssetName("Apple Inc");
        sampleInvestment.setAssetType(AssetType.STOCK);
        sampleInvestment.setAmountInvested(new BigDecimal("1000.00"));
        sampleInvestment.setPurchaseDate(LocalDate.now().minusMonths(6));
        sampleInvestment.setExpectedReturnRate(new BigDecimal("0.0800"));
        sampleInvestment.setCurrentValue(new BigDecimal("1040.00"));
    }

    @Test
    void list_returnsAllNonDeletedInvestmentsForUser() {
        when(repository.findByUserIdAndDeletedFalse(userId))
                .thenReturn(List.of(sampleInvestment));

        List<InvestmentResponse> result = service.list(userId, null);

        assertEquals(1, result.size());
        assertEquals("Apple Inc", result.get(0).assetName());
        verify(repository).findByUserIdAndDeletedFalse(userId);
    }

    @Test
    void list_withTypeFilter_callsFilteredRepository() {
        when(repository.findByUserIdAndAssetTypeAndDeletedFalse(userId, AssetType.STOCK))
                .thenReturn(List.of(sampleInvestment));

        List<InvestmentResponse> result = service.list(userId, AssetType.STOCK);

        assertEquals(1, result.size());
        verify(repository).findByUserIdAndAssetTypeAndDeletedFalse(userId, AssetType.STOCK);
        verify(repository, never()).findByUserIdAndDeletedFalse(any());
    }

    @Test
    void create_savesAndReturnsResponse() {
        InvestmentRequest req = new InvestmentRequest(
                "Tesla", AssetType.STOCK,
                new BigDecimal("2000.00"),
                LocalDate.now().minusMonths(1),
                new BigDecimal("0.10"),
                null, null);

        when(repository.save(any(Investment.class))).thenAnswer(inv -> {
            Investment saved = inv.getArgument(0);
            // Simulate @PrePersist
            return saved;
        });

        InvestmentResponse resp = service.create(userId, req);

        assertEquals("Tesla", resp.assetName());
        assertEquals(AssetType.STOCK, resp.assetType());
        assertNotNull(resp.amountInvested());
        verify(repository).save(any(Investment.class));
    }

    @Test
    void getById_notFound_throwsResourceNotFoundException() {
        when(repository.findByIdAndUserIdAndDeletedFalse(investmentId, userId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> service.getById(userId, investmentId));
    }

    @Test
    void delete_marksInvestmentAsDeleted() {
        when(repository.findByIdAndUserIdAndDeletedFalse(investmentId, userId))
                .thenReturn(Optional.of(sampleInvestment));
        when(repository.save(any())).thenReturn(sampleInvestment);

        service.delete(userId, investmentId);

        assertTrue(sampleInvestment.isDeleted());
        verify(repository).save(sampleInvestment);
    }

    @Test
    void toResponse_computesCurrentValueDynamically() {
        // Purchase 12 months ago at 12% annual → approximately 1126.83
        sampleInvestment.setAmountInvested(new BigDecimal("1000.00"));
        sampleInvestment.setExpectedReturnRate(new BigDecimal("0.12"));
        sampleInvestment.setPurchaseDate(LocalDate.now().minusMonths(12));

        InvestmentResponse resp = service.toResponse(sampleInvestment);

        // Current value must be strictly greater than amount invested
        assertTrue(resp.currentValue().compareTo(new BigDecimal("1000.00")) > 0,
                "Current value after 12 months at 12% should exceed original investment");

        // Gain/loss absolute must be positive
        assertTrue(resp.gainLossAbsolute().compareTo(BigDecimal.ZERO) > 0);

        // Gain/loss percent must be positive
        assertTrue(resp.gainLossPercent().compareTo(BigDecimal.ZERO) > 0);
    }
}
