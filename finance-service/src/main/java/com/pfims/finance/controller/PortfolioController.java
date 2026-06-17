package com.pfims.finance.controller;

import com.pfims.finance.dto.request.RetirementSettingsRequest;
import com.pfims.finance.dto.response.PortfolioOverviewResponse;
import com.pfims.finance.dto.response.RetirementProjectionResponse;
import com.pfims.finance.dto.response.RetirementSettingsResponse;
import com.pfims.finance.service.PortfolioService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/portfolio")
public class PortfolioController {

    private final PortfolioService service;

    public PortfolioController(PortfolioService service) {
        this.service = service;
    }

    @GetMapping("/overview")
    public PortfolioOverviewResponse overview(@RequestHeader("X-User-Id") UUID userId) {
        return service.getOverview(userId);
    }

    /**
     * The gateway extracts the user's date of birth from the JWT and passes it
     * here as the X-Date-Of-Birth header (ISO 8601: YYYY-MM-DD).
     */
    @GetMapping("/retirement")
    public RetirementProjectionResponse retirement(
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-Date-Of-Birth")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateOfBirth) {
        return service.getRetirementProjection(userId, dateOfBirth);
    }

    @GetMapping("/retirement-settings")
    public RetirementSettingsResponse getSettings(@RequestHeader("X-User-Id") UUID userId) {
        return service.getSettings(userId);
    }

    @PutMapping("/retirement-settings")
    public RetirementSettingsResponse updateSettings(
            @RequestHeader("X-User-Id") UUID userId,
            @Valid @RequestBody RetirementSettingsRequest body) {
        return service.updateSettings(userId, body);
    }
}
