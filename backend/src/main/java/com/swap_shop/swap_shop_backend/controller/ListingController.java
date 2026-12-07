
package com.swap_shop.swap_shop_backend.controller;

import com.swap_shop.swap_shop_backend.entity.Category;
import com.swap_shop.swap_shop_backend.entity.Listing;
import com.swap_shop.swap_shop_backend.entity.User;
import com.swap_shop.swap_shop_backend.repository.CategoryRepository;
import com.swap_shop.swap_shop_backend.repository.ListingRepository;
import com.swap_shop.swap_shop_backend.service.UserService;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.*;

@RestController
@RequestMapping("/api/listings")
public class ListingController {

    private final ListingRepository listingRepository;
    private final CategoryRepository categoryRepository;
    private final UserService userService;

    private static final long MAX_IMAGE_SIZE = 5 * 1024 * 1024;

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    public ListingController(
            ListingRepository listingRepository,
            CategoryRepository categoryRepository,
            UserService userService) {

        this.listingRepository = listingRepository;
        this.categoryRepository = categoryRepository;
        this.userService = userService;
    }

    // =========================================================
    // CREATE LISTING
    // =========================================================

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> createListing(
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam BigDecimal price,
            @RequestParam Long categoryId,
            @RequestParam(required = false) MultipartFile image,
            Authentication authentication) {

        if (title == null || title.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Title is required");
        }

        if (description == null || description.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Description is required");
        }

        if (price == null || price.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Price must be zero or greater");
        }

        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Category not found"));

        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "You must be logged in to create a listing");
        }

        User owner = userService.findUserByEmail(authentication.getName());

        if (owner == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "User not found");
        }

        String imagePath = null;

        if (image != null && !image.isEmpty()) {
            validateImage(image);

            try {
                Path uploadDir = Path.of("uploads");
                Files.createDirectories(uploadDir);

                String originalFilename = image.getOriginalFilename();
                String extension = "";

                if (originalFilename != null && originalFilename.contains(".")) {
                    extension = originalFilename.substring(
                            originalFilename.lastIndexOf("."));
                }

                String filename = UUID.randomUUID() + extension;

                Files.copy(
                        image.getInputStream(),
                        uploadDir.resolve(filename),
                        StandardCopyOption.REPLACE_EXISTING
                );

                imagePath = "/uploads/" + filename;

            } catch (IOException e) {
                throw new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Could not save image");
            }
        }

        Listing listing = new Listing();

        listing.setTitle(title.trim());
        listing.setDescription(description.trim());
        listing.setPrice(price);
        listing.setCategory(category);
        listing.setOwner(owner);
        listing.setImagePath(imagePath);

        Listing savedListing = listingRepository.save(listing);

        Map<String, Object> response = new HashMap<>();

        response.put("message", "Listing created successfully");
        response.put("id", savedListing.getId());
        response.put("title", savedListing.getTitle());
        response.put("description", savedListing.getDescription());
        response.put("price", savedListing.getPrice());
        response.put("categoryId", savedListing.getCategory().getId());
        response.put("categoryName", savedListing.getCategory().getName());
        response.put("imagePath", savedListing.getImagePath() == null
                ? "" : savedListing.getImagePath());
        response.put("status", savedListing.getStatus().name());

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // =========================================================
    // GET ALL LISTINGS
    // =========================================================

    @GetMapping
    public ResponseEntity<Map<String, Object>> getListings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId) {

        System.out.println("========== GET LISTINGS WAS CALLED ==========");
        System.out.println("Page: " + page);
        System.out.println("Keyword: " + keyword);
        System.out.println("Category ID: " + categoryId);

        if (page < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page number cannot be negative");
        }

        List<Listing> filteredListings;

        if (keyword != null && !keyword.isBlank() && categoryId != null) {
            filteredListings = listingRepository.searchByKeywordAndCategory(
                    keyword.trim(),
                    categoryId
            );

        } else if (keyword != null && !keyword.isBlank()) {
            String searchKeyword = keyword.trim();

            filteredListings =
                    listingRepository
                            .findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
                                    searchKeyword,
                                    searchKeyword
                            );

        } else if (categoryId != null) {
            filteredListings = listingRepository.findByCategoryId(categoryId);

        } else {
            Page<Listing> listingPage = listingRepository.findAll(
                    PageRequest.of(
                            page,
                            20,
                            Sort.by(Sort.Direction.DESC, "createdAt")
                    )
            );

            return buildListingsResponse(
                    listingPage.getContent(),
                    page,
                    listingPage.hasNext()
            );
        }

        int startIndex = page * 20;
        int endIndex = Math.min(startIndex + 20, filteredListings.size());

        List<Listing> pageListings;
        if (startIndex >= filteredListings.size()) {
            pageListings = List.of();
        } else {
            pageListings = filteredListings.subList(startIndex, endIndex);
        }

        boolean hasMore = endIndex < filteredListings.size();

        return buildListingsResponse(pageListings, page, hasMore);
    }

    // =========================================================
    // UPDATE LISTING
    // =========================================================

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> updateListing(
            @PathVariable Long id,
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam BigDecimal price,
            @RequestParam Long categoryId,
            @RequestParam(required = false) MultipartFile image,
            Authentication authentication) {

        // Check authentication
        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "You must be logged in"
            );
        }

        User owner = userService.findUserByEmail(authentication.getName());

        if (owner == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );
        }

        // Find listing
        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Listing not found"
                ));

        // Check listing ownership
        if (!listing.getOwner().getId().equals(owner.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot edit someone else's listing"
            );
        }

        // Validate information
        if (title == null || title.trim().isEmpty()
                || description == null || description.trim().isEmpty()
                || price == null || price.compareTo(BigDecimal.ZERO) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please provide a valid title, description, and price"
            );
        }

        // Find category
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Category not found"
                ));

        // Update listing information
        listing.setTitle(title.trim());
        listing.setDescription(description.trim());
        listing.setPrice(price);
        listing.setCategory(category);

        // Update image only if a new image was provided
        if (image != null && !image.isEmpty()) {

            validateImage(image);

            try {
                Path uploadDir = Path.of("uploads");
                Files.createDirectories(uploadDir);

                String originalFilename = image.getOriginalFilename();
                String extension = "";

                if (originalFilename != null && originalFilename.contains(".")) {
                    extension = originalFilename.substring(
                            originalFilename.lastIndexOf(".")
                    );
                }

                String filename = UUID.randomUUID() + extension;

                Path filePath = uploadDir.resolve(filename);

                Files.copy(
                        image.getInputStream(),
                        filePath,
                        StandardCopyOption.REPLACE_EXISTING
                );

                listing.setImagePath("/uploads/" + filename);

            } catch (IOException e) {
                throw new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Could not save image"
                );
            }
        }

        // Save updated listing
        Listing updatedListing = listingRepository.save(listing);

        Map<String, Object> response = new HashMap<>();

        response.put("message", "Listing updated successfully");
        response.put("id", updatedListing.getId());
        response.put("title", updatedListing.getTitle());
        response.put("description", updatedListing.getDescription());
        response.put("price", updatedListing.getPrice());
        response.put("categoryId", updatedListing.getCategory().getId());
        response.put("categoryName", updatedListing.getCategory().getName());
        response.put("imagePath", updatedListing.getImagePath() == null
                ? "" : updatedListing.getImagePath());
        response.put("status", updatedListing.getStatus().name());

        return ResponseEntity.ok(response);
    }


    // =========================================================
    // DELETE LISTING
    // =========================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteListing(
            @PathVariable Long id,
            Authentication authentication) {

        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "You must be logged in"
            );
        }

        User owner = userService.findUserByEmail(authentication.getName());

        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Listing not found"
                ));

        // Only the owner can delete their listing
        if (!listing.getOwner().getId().equals(owner.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot delete someone else's listing"
            );
        }

        listingRepository.delete(listing);

        Map<String, String> response = new HashMap<>();
        response.put("message", "Listing deleted successfully");

        return ResponseEntity.ok(response);
    }

    

    // =========================================================
    // GET ONE LISTING BY ID
    // =========================================================

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getListingById(
            @PathVariable Long id) {

        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Listing not found"));

        Map<String, Object> response = new HashMap<>();

        response.put("id", listing.getId());
        response.put("title", listing.getTitle());
        response.put("description", listing.getDescription());
        response.put("price", listing.getPrice());
        response.put("categoryId", listing.getCategory().getId());
        response.put("categoryName", listing.getCategory().getName());
        response.put("imagePath", listing.getImagePath() == null
                ? "" : listing.getImagePath());
        response.put("status", listing.getStatus().name());
        response.put("ownerId", listing.getOwner().getId());

        return ResponseEntity.ok(response);
    }

    // =========================================================
    // GET MY LISTINGS
    // =========================================================

    @GetMapping("/my-listings")
    public ResponseEntity<List<Map<String, Object>>> getMyListings(
            Authentication authentication) {

        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "You must be logged in");
        }

        User owner = userService.findUserByEmail(authentication.getName());

        if (owner == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found");
        }

        List<Listing> myListings =
                listingRepository.findByOwnerId(owner.getId());

        List<Map<String, Object>> response = new ArrayList<>();

        for (Listing listing : myListings) {

            Map<String, Object> item = new HashMap<>();

            item.put("id", listing.getId());
            item.put("title", listing.getTitle());
            item.put("description", listing.getDescription());
            item.put("price", listing.getPrice());
            item.put("categoryName", listing.getCategory().getName());
            item.put("imagePath", listing.getImagePath());
            item.put("status", listing.getStatus().name());

            response.add(item);
        }

        return ResponseEntity.ok(response);
    }

    // =========================================================
    // BUILD LISTINGS RESPONSE
    // =========================================================

    private ResponseEntity<Map<String, Object>> buildListingsResponse(
            List<Listing> listings,
            int page,
            boolean hasMore) {

        List<Map<String, Object>> listingResponse = new ArrayList<>();

        for (Listing listing : listings) {

            Map<String, Object> item = new HashMap<>();

            item.put("id", listing.getId());
            item.put("title", listing.getTitle());
            item.put("description", listing.getDescription());
            item.put("price", listing.getPrice());
            item.put("categoryId", listing.getCategory().getId());
            item.put("categoryName", listing.getCategory().getName());
            item.put("imagePath", listing.getImagePath() == null
                    ? "" : listing.getImagePath());
            item.put("status", listing.getStatus().name());

            listingResponse.add(item);
        }

        Map<String, Object> response = new HashMap<>();

        response.put("listings", listingResponse);
        response.put("currentPage", page);
        response.put("hasMore", hasMore);

        return ResponseEntity.ok(response);
    }

    // =========================================================
    // IMAGE VALIDATION
    // =========================================================

    private void validateImage(MultipartFile image) {

        if (image.getSize() > MAX_IMAGE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Image must be smaller than 5 MB"
            );
        }

        String contentType = image.getContentType();

        if (contentType == null || !ALLOWED_IMAGE_TYPES.contains(contentType)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only JPEG, PNG, and WebP images are allowed"
            );
        }
    }

    // =========================================================
    // ERROR HANDLER
    // =========================================================

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleResponseStatusException(
            ResponseStatusException ex) {

        Map<String, String> error = new HashMap<>();

        error.put("message", ex.getReason());

        return ResponseEntity
                .status(ex.getStatusCode())
                .body(error);
    }
}
