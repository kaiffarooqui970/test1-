package com.pfims.finance.repository;

import com.pfims.finance.domain.entity.Expenditure;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ExpenditureRepository extends JpaRepository<Expenditure, UUID> {

    List<Expenditure> findByUserId(UUID userId);

    List<Expenditure> findByUserIdAndCategory(UUID userId, String category);

    Optional<Expenditure> findByIdAndUserId(UUID id, UUID userId);
}
