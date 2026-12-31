package com.projectgamma.ecommerce.audit;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/** Describes what an update changed, for the action log: "price from 12.34 to 99.10, name from A to B". */
public class Changes {

    private final List<String> changes = new ArrayList<>();

    public Changes add(String field, Object before, Object after) {
        if (!same(before, after)) {
            changes.add(field + " from " + before + " to " + after);
        }
        return this;
    }

    /** For long or personal values: says that the field changed, not what it contains. */
    public Changes addNameOnly(String field, Object before, Object after) {
        if (!same(before, after)) {
            changes.add(field);
        }
        return this;
    }

    private boolean same(Object before, Object after) {
        if (before instanceof BigDecimal a && after instanceof BigDecimal b) {
            return a.compareTo(b) == 0; // 10 and 10.00 are the same price
        }
        return Objects.equals(before, after);
    }

    @Override
    public String toString() {
        return changes.isEmpty() ? "nothing changed" : String.join(", ", changes);
    }
}
