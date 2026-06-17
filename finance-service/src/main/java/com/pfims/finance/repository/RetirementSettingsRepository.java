package com.pfims.finance.repository;

import com.pfims.finance.domain.entity.RetirementSettings;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface RetirementSettingsRepository extends JpaRepository<RetirementSettings, UUID> {

    Optional<RetirementSettings> findByUserId(UUID userId);
}
