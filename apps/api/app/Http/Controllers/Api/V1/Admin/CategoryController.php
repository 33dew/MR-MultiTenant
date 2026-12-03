<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Catalogue\Actions\DeleteCategory;
use App\Catalogue\Actions\SaveCategory;
use App\Catalogue\CategoryHasChildren;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CreateCategoryRequest;
use App\Http\Requests\Admin\UpdateCategoryRequest;
use App\Http\Resources\Admin\CategoryResource;
use App\Models\Category;
use App\Models\Collections\CategoryCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class CategoryController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $categories = Category::query()->withCount('products')->ordered()->get();

        return CategoryResource::collection(CategoryCollection::make($categories->all())->toTree());
    }

    public function store(CreateCategoryRequest $request, SaveCategory $saveCategory): JsonResponse
    {
        return (new CategoryResource($saveCategory(new Category, $request->categoryAttributes())))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Category $category): CategoryResource
    {
        return new CategoryResource($category->loadCount('products'));
    }

    public function update(UpdateCategoryRequest $request, Category $category, SaveCategory $saveCategory): CategoryResource
    {
        return new CategoryResource($saveCategory($category, $request->categoryAttributes()));
    }

    /**
     * @throws CategoryHasChildren
     */
    public function destroy(Category $category, DeleteCategory $deleteCategory): Response
    {
        $deleteCategory($category);

        return response()->noContent();
    }
}
