import { useState } from 'react';
import { X } from 'lucide-react';
import { Category, Product } from '../types';

interface AddProductModalProps {
  isOpen: boolean;
  categories: Category[];
  onClose: () => void;
  onSave: (product: Product) => Promise<void>;
}

export function AddProductModal({ isOpen, categories, onClose, onSave }: AddProductModalProps) {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'Serums');
  const [sizeLabel, setSizeLabel] = useState('30 ml');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState(1299);
  const [stock, setStock] = useState(25);
  const [tag, setTag] = useState('New Arrival');
  const [shortDescription, setShortDescription] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const slug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const productSku =
      sku.trim().toUpperCase() ||
      `${slug.slice(0, 3).toUpperCase()}-${sizeLabel.replace(/[^0-9]/g, '') || 'STD'}`;

    const newProduct: Product = {
      id: slug,
      slug,
      name: trimmedName,
      categoryId,
      tag: tag.trim() || 'Essential',
      tagFeatured: false,
      shortDescription: shortDescription.trim() || `${trimmedName} botanical formula`,
      mobileSummary: `${sizeLabel} · ${categoryId}`,
      description:
        shortDescription.trim() ||
        `${trimmedName} formulated for balanced, calm daily skincare rituals.`,
      defaultSize: sizeLabel.trim() || '30 ml',
      defaultPrice: Math.max(0, Number(price) || 0),
      currency: 'INR',
      sizes: [
        {
          sku: productSku,
          label: sizeLabel.trim() || '30 ml',
          price: Math.max(0, Number(price) || 0),
          stock: Math.max(0, Number(stock) || 0),
        },
      ],
      rating: 5.0,
      reviewCount: 0,
      phLabel: 'pH 5.5',
      claimLabel: 'Fragrance-free',
      image: '/images/prod_glow_serum.jpg',
      galleryImages: ['/images/prod_glow_serum.jpg'],
      actives: [{ name: 'Botanical Complex', benefit: 'Supports healthy skin barrier' }],
      howToUse: 'Apply evenly onto clean skin as part of your daily routine.',
      stock: Math.max(0, Number(stock) || 0),
      inStock: Math.max(0, Number(stock) || 0) > 0,
      updatedAt: new Date().toISOString(),
    };

    setSaving(true);
    try {
      await onSave(newProduct);
      setName('');
      setSku('');
      setShortDescription('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md glass-modal-backdrop backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-product-title"
        className="w-full max-w-lg rounded-xl liquid-glass-surface p-gutter-xl flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-gutter-sm">
          <div>
            <h2 id="add-product-title" className="font-headline text-headline-md text-light-on-surface">
              Add New Product
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Publishes directly to the live VERDÉA Firestore catalog.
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs sm:col-span-2">
              <span className="font-label text-label-md text-light-on-surface">Product name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Rosehip Night Oil"
                className="w-full rounded-md liquid-glass-input px-gutter-md py-2 font-body text-body-md text-light-on-surface"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Category</span>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-md liquid-glass-input px-gutter-md py-2 font-body text-body-md text-light-on-surface"
              >
                {(categories.length > 0
                  ? categories
                  : [
                      { id: 'Serums', title: 'Serums' },
                      { id: 'Moisturizers', title: 'Moisturizers' },
                      { id: 'Cleansers', title: 'Cleansers' },
                      { id: 'SPF', title: 'Mineral SPF' },
                    ]
                ).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Tag</span>
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                className="w-full rounded-md liquid-glass-input px-gutter-md py-2 font-body text-body-md text-light-on-surface"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Size label</span>
              <input
                type="text"
                required
                value={sizeLabel}
                onChange={(e) => setSizeLabel(e.target.value)}
                className="w-full rounded-md liquid-glass-input px-gutter-md py-2 font-body text-body-md text-light-on-surface"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">SKU</span>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g., RNO-30"
                className="w-full rounded-md liquid-glass-input px-gutter-md py-2 font-mono text-mono-sm text-light-on-surface"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Price (INR)</span>
              <input
                type="number"
                min={0}
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full rounded-md liquid-glass-input px-gutter-md py-2 font-mono text-mono-md text-light-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">Initial stock</span>
              <input
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full rounded-md liquid-glass-input px-gutter-md py-2 font-mono text-mono-md text-light-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs sm:col-span-2">
              <span className="font-label text-label-md text-light-on-surface">
                Short description
              </span>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Key actives and benefits shown on the storefront card"
                className="w-full rounded-md liquid-glass-input px-gutter-md py-2 font-body text-body-md text-light-on-surface"
              />
            </label>
          </div>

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
              disabled={saving}
              className="px-gutter-lg py-2.5 rounded-md liquid-glass-pill-active font-label text-label-md disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Add product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
