package com.projectgamma.ecommerce.config;

import com.projectgamma.ecommerce.common.exception.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.servlet.HandlerInterceptor;

/** Rejects out-of-range ?page, ?size and ?limit values with 400 before they reach a query. */
public class PagingParameterInterceptor implements HandlerInterceptor {

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        requireAtLeast(request, "page", 0);
        requireAtLeast(request, "size", 1);
        requireAtLeast(request, "limit", 1);
        return true;
    }

    private void requireAtLeast(HttpServletRequest request, String name, int minimum) {
        String value = request.getParameter(name);
        if (value == null) {
            return;
        }
        try {
            if (Integer.parseInt(value.trim()) < minimum) {
                throw ApiException.badRequest("'" + name + "' must be at least " + minimum);
            }
        } catch (NumberFormatException ignored) {
            // not a number: Spring's own conversion reports it
        }
    }
}
