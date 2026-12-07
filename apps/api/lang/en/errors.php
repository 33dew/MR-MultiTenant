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
    'legal' => [
        'acceptance_outdated' => 'The terms or the privacy policy changed before the order was placed. Read the current versions and accept them again.',
        'changed' => 'The document has changed since the form was opened (version :expected, now :actual). Reload it and apply your changes again.',
    ],
    'pages' => [
        'too_many_media' => 'A page may use at most :max images.',
    ],
    'media' => [
        'in_use' => 'The image cannot be deleted because it is used by: :usages. Remove it from there first.',
        'used_by_product' => 'product ":name"',
        'used_by_page' => 'page ":slug" in the :store store',
        'used_by_store_seo' => 'sharing image of the :store store',
        'not_an_image' => 'The :attribute must be a JPEG, PNG, WebP or AVIF image.',
        'too_large_dimensions' => 'The image in :attribute may be at most :max pixels wide and high.',
        'too_many_pixels' => 'The image in :attribute may have at most :max megapixels.',
        'damaged' => 'The image in :attribute is damaged or incomplete.',
        'not_ready' => 'The image is still being processed or its processing failed.',
        'not_failed' => 'Only failed processing can be retried.',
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
