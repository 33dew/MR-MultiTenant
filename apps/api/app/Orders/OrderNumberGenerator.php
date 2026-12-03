<?php

namespace App\Orders;

use App\Models\Store;
use Illuminate\Support\Facades\DB;
use RuntimeException;

final readonly class OrderNumberGenerator
{
    public function next(Store $store, int $year): string
    {
        $row = DB::selectOne(
            'INSERT INTO order_number_sequences (store_id, year, last_number) VALUES (?, ?, 1)
             ON CONFLICT (store_id, year) DO UPDATE SET last_number = order_number_sequences.last_number + 1
             RETURNING last_number',
            [$store->id, $year],
        );
        $number = is_object($row) && isset($row->last_number) && is_numeric($row->last_number)
            ? (int) $row->last_number
            : throw new RuntimeException('Could not allocate an order number.');

        return sprintf('%s-%d-%06d', $store->order_number_prefix, $year, $number);
    }
}
