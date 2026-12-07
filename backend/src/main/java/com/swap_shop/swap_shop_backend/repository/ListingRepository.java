
package com.swap_shop.swap_shop_backend.repository;

import com.swap_shop.swap_shop_backend.entity.Listing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ListingRepository extends JpaRepository<Listing, Long> {

    List<Listing>
    findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
            String title,
            String description
    );

    List<Listing> findByCategoryId(Long categoryId);

    @Query("""
        SELECT l FROM Listing l
        WHERE (
            LOWER(l.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(l.description) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
        AND l.category.id = :categoryId
        ORDER BY l.createdAt DESC
    """)
    List<Listing> searchByKeywordAndCategory(
            @Param("keyword") String keyword,
            @Param("categoryId") Long categoryId
    );

    List<Listing> findByOwnerId(Long ownerId);

    List<Listing> findByOwnerIdAndId(Long ownerId, Long id);
}
