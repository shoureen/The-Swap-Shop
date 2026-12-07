
package com.swap_shop.swap_shop_backend.config;

import com.swap_shop.swap_shop_backend.entity.Category;
import com.swap_shop.swap_shop_backend.repository.CategoryRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class CategorySeeder {

    @Bean
    CommandLineRunner seedCategories(
            CategoryRepository categoryRepository) {

        return args -> {
            List<String> categories = List.of(
                    "Textbooks",
                    "Electronics",
                    "Furniture",
                    "Clothing",
                    "School Supplies",
                    "Dorm Items",
                    "Appliances",
                    "Books & Media",
                    "Sports",
                    "Other"
            );

            for (String name : categories) {
                if (categoryRepository.findByName(name).isEmpty()) {
                    categoryRepository.save(new Category(name));
                }
            }

            System.out.println("Category seeding completed.");
        };
    }
}
