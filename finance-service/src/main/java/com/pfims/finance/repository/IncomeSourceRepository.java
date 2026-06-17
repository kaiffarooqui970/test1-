package com.pfims.finance.repository;

import com.pfims.finance.domain.entity.IncomeSource;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IncomeSourceRepository extends JpaRepository<IncomeSource, UUID> {

    List<IncomeSource> findByUserId(UUID userId);

    Optional<IncomeSource> findByIdAndUserId(UUID id, UUID userId);
}
