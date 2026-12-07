<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('newsletter_subscriptions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->string('email');
            $table->string('status', 16);
            $table->string('source', 16);
            $table->char('confirm_token_hash', 64)->nullable()->unique();
            $table->text('confirm_token')->nullable();
            $table->timestamp('confirm_token_expires_at')->nullable();
            $table->timestamp('requested_at');
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('unsubscribed_at')->nullable();
            $table->timestamps();

            $table->unique(['store_id', 'email']);
            $table->index(['store_id', 'status', 'id']);
        });

        DB::statement("ALTER TABLE newsletter_subscriptions ADD CONSTRAINT newsletter_subscriptions_status_check CHECK (status IN ('pending', 'confirmed', 'unsubscribed'))");
        DB::statement("ALTER TABLE newsletter_subscriptions ADD CONSTRAINT newsletter_subscriptions_source_check CHECK (source IN ('form', 'checkout', 'registration'))");

        Schema::create('newsletter_consent_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('newsletter_subscription_id')->constrained()->cascadeOnDelete();
            $table->foreignId('request_event_id')->nullable()->constrained('newsletter_consent_events')->cascadeOnDelete();
            $table->string('type', 16);
            $table->unsignedSmallInteger('consent_version')->nullable();
            $table->text('consent_text')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at');

            $table->index(['newsletter_subscription_id', 'type', 'id']);
            $table->index('request_event_id');
        });

        DB::statement("ALTER TABLE newsletter_consent_events ADD CONSTRAINT newsletter_consent_events_type_check CHECK (type IN ('requested', 'confirmed', 'unsubscribed'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('newsletter_consent_events');
        Schema::dropIfExists('newsletter_subscriptions');
    }
};
