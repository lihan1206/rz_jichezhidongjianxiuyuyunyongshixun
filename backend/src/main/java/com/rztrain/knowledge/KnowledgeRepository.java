package com.rztrain.knowledge;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KnowledgeRepository extends JpaRepository<KnowledgeEntity, Long> {
    List<KnowledgeEntity> findAllByOrderByIdAsc();
}

