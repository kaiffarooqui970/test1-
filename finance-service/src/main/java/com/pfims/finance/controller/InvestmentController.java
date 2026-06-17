package com.pfims.finance.controller;

import com.pfims.finance.domain.enums.AssetType;
import com.pfims.finance.dto.request.InvestmentRequest;
import com.pfims.finance.dto.response.InvestmentResponse;
import com.pfims.finance.service.InvestmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/investments")
public class InvestmentController {

    private final InvestmentService service;

    public InvestmentController(InvestmentService service) {
        this.service = service;
    }

    @GetMapping
    public List<InvestmentResponse> list(
            @RequestHeader("X-User-Id") UUID userId,
            @RequestParam(required = false) AssetType type) {
        return service.list(userId, type);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InvestmentResponse create(
            @RequestHeader("X-User-Id") UUID userId,
            @Valid @RequestBody InvestmentRequest body) {
        return service.create(userId, body);
    }

    @GetMapping("/{id}")
    public InvestmentResponse getById(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable UUID id) {
        return service.getById(userId, id);
    }

    @PutMapping("/{id}")
    public InvestmentResponse update(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable UUID id,
            @Valid @RequestBody InvestmentRequest body) {
        return service.update(userId, id, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable UUID id) {
        service.delete(userId, id);
    }
}
