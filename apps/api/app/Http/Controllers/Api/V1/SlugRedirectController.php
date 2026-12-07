<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\SlugRedirectResource;
use App\Models\Category;
use App\Models\Product;
use App\Seo\SlugRedirect;
use App\Stores\CurrentStore;
use Illuminate\Database\Eloquent\Builder;

final class SlugRedirectController extends Controller
{
    public function product(CurrentStore $currentStore, string $slug): SlugRedirectResource
    {
        $product = Product::query()
            ->visibleIn($currentStore->require())
            ->whereHas('slugRedirects', fn (Builder $redirects) => $redirects->where('slug', $slug))
            ->firstOrFail();

        return new SlugRedirectResource(new SlugRedirect($product->slug));
    }

    public function category(string $slug): SlugRedirectResource
    {
        $category = Category::query()
            ->whereHas('slugRedirects', fn (Builder $redirects) => $redirects->where('slug', $slug))
            ->firstOrFail();

        return new SlugRedirectResource(new SlugRedirect($category->slug));
    }
}
