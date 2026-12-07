<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\NewsletterStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListNewsletterSubscriptionsRequest;
use App\Http\Resources\Admin\NewsletterSubscriptionResource;
use App\Models\NewsletterSubscription;
use App\Models\Store;
use App\Newsletter\SubscribersCsv;
use App\Stores\CurrentStore;
use Carbon\CarbonImmutable;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class NewsletterSubscriptionController extends Controller
{
    public function index(ListNewsletterSubscriptionsRequest $request, Store $store): AnonymousResourceCollection
    {
        $search = $request->search();

        return NewsletterSubscriptionResource::collection(
            $store->newsletterSubscriptions()
                ->filtered($request->status(), $search)
                ->orderByDesc('id')
                ->paginate(50)
                ->withQueryString(),
        )->additional(['counts' => $this->countsByStatus($store, $search)]);
    }

    public function export(ListNewsletterSubscriptionsRequest $request, Store $store, CurrentStore $currentStore, SubscribersCsv $csv): StreamedResponse
    {
        $status = $request->status();
        $search = $request->search();
        $filename = sprintf('newsletter-%s-%s.csv', $store->slug, CarbonImmutable::now()->format('Y-m-d'));

        return response()->streamDownload(function () use ($store, $currentStore, $csv, $status, $search): void {
            $output = fopen('php://output', 'wb');

            if ($output === false) {
                return;
            }

            $currentStore->runAs($store, fn () => $csv->write(
                NewsletterSubscription::query()->filtered($status, $search),
                $output,
            ));

            fclose($output);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** @return array{pending: int, confirmed: int, unsubscribed: int} */
    private function countsByStatus(Store $store, ?string $search): array
    {
        $totals = $store->newsletterSubscriptions()
            ->filtered(null, $search)
            ->toBase()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');
        $count = function (NewsletterStatus $status) use ($totals): int {
            $total = $totals->get($status->value);

            return is_numeric($total) ? (int) $total : 0;
        };

        return [
            'pending' => $count(NewsletterStatus::Pending),
            'confirmed' => $count(NewsletterStatus::Confirmed),
            'unsubscribed' => $count(NewsletterStatus::Unsubscribed),
        ];
    }
}
