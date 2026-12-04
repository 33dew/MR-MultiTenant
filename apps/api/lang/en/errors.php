<?php

return [
    'unauthenticated' => 'Unauthenticated.',
    'store_domains' => [
        'one_primary' => 'Exactly one domain must be primary.',
    ],
    'store_not_selected' => 'Select a store with the :header header.',
    'primary_store' => [
        'cannot_delete' => 'The primary store cannot be deleted. Make another store primary first.',
        'cannot_demote' => 'The primary store cannot be demoted. Make another store primary instead.',
        'must_be_active' => 'The primary store must be active.',
    ],
    'store_has_orders' => [
        'cannot_delete' => 'A store with orders cannot be deleted. Deactivate it instead.',
        'cannot_change_prefix' => 'The order number prefix cannot change once the store has orders.',
    ],
    'category' => [
        'has_children' => 'The category has subcategories. Move or delete them first.',
        'cycle' => 'A category cannot be moved into itself or its subcategory.',
        'foreign_store' => 'Categories must belong to the stores the product is assigned to.',
    ],
    'cart' => [
        'changed' => 'The cart has changed since the summary was shown (version :expected, now :actual). Review it and place the order again.',
        'checked_out' => 'This cart has already been checked out.',
        'empty' => 'The cart is empty.',
        'product_unavailable' => 'This product is not available in this store.',
        'product_out_of_stock' => 'This product is out of stock.',
    ],
    'address' => [
        'default_required' => 'Choose another default address instead of unsetting this one.',
    ],
    'order' => [
        'invalid_transition' => 'An order cannot change status from :from to :to.',
    ],
    'page' => [
        'changed' => 'The page has changed since the editor opened it (version :expected, now :actual). Reload it and apply your changes again.',
    ],
    'json' => [
        'object' => 'The :attribute must be an object.',
        'too_large' => 'The :attribute must not be larger than :max KB.',
    ],
    'colour' => [
        'violet' => 'The :attribute must not be violet or lavender. Pick a colour outside the 236–320° hue range.',
    ],
    'password' => [
        'null_bytes' => 'The :attribute must not contain null bytes.',
        'too_long' => 'The :attribute must not be longer than :max bytes.',
    ],
];
