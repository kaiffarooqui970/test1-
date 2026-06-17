package com.pfims.finance.controller;

import com.pfims.finance.dto.request.IncomeSourceRequest;
import com.pfims.finance.dto.response.IncomeSourceResponse;
import com.pfims.finance.service.IncomeSourceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/income")
public class IncomeSourceController {

    private final IncomeSourceService service;

    public IncomeSourceController(IncomeSourceService service) {
        this.service = service;
    }

    @GetMapping
    public List<IncomeSourceResponse> list(@RequestHeader("X-User-Id") UUID userId) {
        return service.list(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public IncomeSourceResponse create(
            @RequestHeader("X-User-Id") UUID userId,
            @Valid @RequestBody IncomeSourceRequest body) {
        return service.create(userId, body);
    }

    @GetMapping("/{id}")
    public IncomeSourceResponse getById(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable UUID id) {
        return service.getById(userId, id);
    }

    @PutMapping("/{id}")
    public IncomeSourceResponse update(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable UUID id,
            @Valid @RequestBody IncomeSourceRequest body) {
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
