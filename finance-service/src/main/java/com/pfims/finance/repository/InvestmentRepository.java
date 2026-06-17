package com.pfims.finance.repository;

import com.pfims.finance.domain.entity.Investment;
import com.pfims.finance.domain.enums.AssetType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InvestmentRepository extends JpaRepository<Investment, UUID> {

    List<Investment> findByUserIdAndDeletedFalse(UUID userId);

    List<Investment> findByUserIdAndAssetTypeAndDeletedFalse(UUID userId, AssetType assetType);

    Optional<Investment> findByIdAndUserIdAndDeletedFalse(UUID id, UUID userId);
}
