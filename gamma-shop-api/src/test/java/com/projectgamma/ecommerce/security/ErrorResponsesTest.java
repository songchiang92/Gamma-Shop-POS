package com.projectgamma.ecommerce.security;

import com.projectgamma.ecommerce.cart.CartController;
import com.projectgamma.ecommerce.cart.CartService;
import com.projectgamma.ecommerce.config.SecurityConfig;
import com.projectgamma.ecommerce.config.UploadsFolder;
import com.projectgamma.ecommerce.order.OrderController;
import com.projectgamma.ecommerce.order.OrderService;
import com.projectgamma.ecommerce.product.ProductController;
import com.projectgamma.ecommerce.product.ProductService;
import com.projectgamma.ecommerce.user.Role;
import com.projectgamma.ecommerce.user.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Status codes the UI relies on. No database needed. */
@WebMvcTest(controllers = {ProductController.class, OrderController.class, CartController.class})
@Import({SecurityConfig.class, UploadsFolder.class})
class ErrorResponsesTest {

    @Autowired
    private MockMvc mvc;
    @MockitoBean
    private ProductService productService;
    @MockitoBean
    private OrderService orderService;
    @MockitoBean
    private CartService cartService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    private void tokenFor(String token, boolean enabled) {
        User user = User.builder().id(1L).email("a@b.com").role(Role.CUSTOMER).enabled(enabled).build();
        when(jwtService.isValid(token)).thenReturn(true);
        when(jwtService.extractUsername(token)).thenReturn("a@b.com");
        when(userDetailsService.loadUserByUsername("a@b.com")).thenReturn(new CustomUserDetails(user));
    }

    @ParameterizedTest
    @CsvSource({"/api/orders", "/api/cart"})
    void expiredTokenIs401SoTheUiCanRefresh(String path) throws Exception {
        mvc.perform(get(path).header("Authorization", "Bearer expired"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void missingTokenIs401ButGuestsCanUseTheCart() throws Exception {
        mvc.perform(get("/api/orders")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/cart").header("X-Guest-Token", "guest")).andExpect(status().isOk());
    }

    @Test
    void wrongRoleIs403() throws Exception {
        tokenFor("customer", true);
        mvc.perform(get("/api/orders").header("Authorization", "Bearer customer")).andExpect(status().isOk());
        mvc.perform(get("/api/admin/orders").header("Authorization", "Bearer customer"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void disabledAccountLosesAccessImmediately() throws Exception {
        tokenFor("disabled", false);
        mvc.perform(get("/api/orders").header("Authorization", "Bearer disabled"))
                .andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @CsvSource({
            "/api/products/abc, 400",
            "/api/products/search, 400",
            "/api/products?size=0, 400",
            "/api/products?page=-1, 400",
            "/api/products?page=x, 400",
            "/api/products/1/nothing-here, 404"})
    void badRequestsAreNotServerErrors(String url, int expected) throws Exception {
        mvc.perform(get(url))
                .andExpect(status().is(expected))
                .andExpect(jsonPath("$.status").value(expected))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void brokenJsonIs400() throws Exception {
        mvc.perform(post("/api/cart/items").header("X-Guest-Token", "guest")
                        .contentType(MediaType.APPLICATION_JSON).content("{bad"))
                .andExpect(status().isBadRequest());
    }
}
