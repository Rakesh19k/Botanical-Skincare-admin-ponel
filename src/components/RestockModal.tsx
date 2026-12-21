import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Product } from '../types';

interface RestockModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRestock: (product: Product, sku: string, quantity: number) => void;
}

export function RestockModal({ isOpen, products, onClose, onRestock }: RestockModalProps) {
  const flatOptions = products.flatMap((product) =>
    product.sizes.map((size) => ({
      product,
      sku: size.sku,
      label: size.label,
      stock: size.stock,
    }))
  );

  const [selectedSku, setSelectedSku] = useState(flatOptions[0]?.sku ?? '');
  const [quantity, setQuantity] = useState(50);

  useEffect(() => {
    if (isOpen && flatOptions.length > 0 && !flatOptions.some((o) => o.sku === selectedSku)) {
      const lowOption = flatOptions.find((o) => o.stock < 15) ?? flatOptions[0];
      setSelectedSku(lowOption.sku);
    }
  }, [isOpen, flatOptions, selectedSku]);

  if (!isOpen || flatOptions.length === 0) return null;

  const activeOption = flatOptions.find((o) => o.sku === selectedSku) ?? flatOptions[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOption || quantity <= 0) return;
    onRestock(activeOption.product, activeOption.sku, quantity);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md glass-modal-backdrop backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="restock-modal-title"
        className="w-full max-w-md rounded-xl liquid-glass-surface p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              id="restock-modal-title"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Restock SKU
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Update live inventory in Firestore for the selected product variant.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-light-on-surface-variant glass-nav-hover"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Product SKU</span>
            <select
              value={activeOption.sku}
              onChange={(e) => setSelectedSku(e.target.value)}
              className="w-full rounded-md liquid-glass-input px-gutter-md py-2.5 font-body text-body-md text-light-on-surface"
            >
              {flatOptions.map((opt) => (
                <option key={opt.sku} value={opt.sku}>
                  {opt.product.name} · {opt.label} ({opt.sku} · {opt.stock} in stock)
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Units to add</span>
            <input
              type="number"
              min={1}
              max={1000}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 0))}
              className="w-full rounded-md liquid-glass-input px-gutter-md py-2.5 font-mono text-mono-md text-light-on-surface tabular-nums"
            />
          </label>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t glass-divider">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-md py-2.5 rounded-md liquid-glass-btn-secondary text-light-on-surface font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-lg py-2.5 rounded-md liquid-glass-pill-active font-label text-label-md"
            >
              Confirm restock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
