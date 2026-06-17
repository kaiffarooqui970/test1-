package com.pfims.finance.controller;

import com.pfims.finance.dto.request.ExpenditureRequest;
import com.pfims.finance.dto.response.ExpenditureResponse;
import com.pfims.finance.service.ExpenditureService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/expenditures")
public class ExpenditureController {

    private final ExpenditureService service;

    public ExpenditureController(ExpenditureService service) {
        this.service = service;
    }

    @GetMapping
    public List<ExpenditureResponse> list(@RequestHeader("X-User-Id") UUID userId) {
        return service.list(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ExpenditureResponse create(
            @RequestHeader("X-User-Id") UUID userId,
            @Valid @RequestBody ExpenditureRequest body) {
        return service.create(userId, body);
    }

    @GetMapping("/{id}")
    public ExpenditureResponse getById(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable UUID id) {
        return service.getById(userId, id);
    }

    @PutMapping("/{id}")
    public ExpenditureResponse update(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable UUID id,
            @Valid @RequestBody ExpenditureRequest body) {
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
