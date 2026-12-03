<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DashboardRequest;
use App\Http\Resources\Admin\DashboardResource;
use App\Orders\Dashboard\SalesDashboard;

final class DashboardController extends Controller
{
    public function __invoke(DashboardRequest $request, SalesDashboard $dashboard): DashboardResource
    {
        return new DashboardResource($dashboard->report($request->days()));
    }
}
