package com.projectgamma.ecommerce.category;

import jakarta.persistence.*;
import lombok.*;

/** A group of products, such as "Clothing". A product has one category or none. */
@Entity
@Table(name = "categories")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;
}
