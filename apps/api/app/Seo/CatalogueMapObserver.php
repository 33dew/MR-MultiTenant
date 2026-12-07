<?php

namespace App\Seo;

final readonly class CatalogueMapObserver
{
    public function __construct(private CatalogueMapper $mapper) {}

    public function saved(): void
    {
        $this->mapper->invalidateAfterCommit();
    }

    public function updated(): void
    {
        $this->mapper->invalidateAfterCommit();
    }

    public function deleted(): void
    {
        $this->mapper->invalidateAfterCommit();
    }

    public function restored(): void
    {
        $this->mapper->invalidateAfterCommit();
    }
}
