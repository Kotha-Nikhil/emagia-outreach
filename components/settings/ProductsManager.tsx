"use client";

import { useState, useEffect } from "react";
import { agentsApiUrl, getProducts } from "@/lib/api/agents";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toaster";
import { Package, Plus, Pencil, Trash2 } from "lucide-react";

interface FullProduct {
  key: string;
  name: string;
  short_name: string;
  description: string;
  key_features: string[];
  pain_points: string[];
  blog_links: string[];
}

const emptyProduct: Partial<FullProduct> = {
  key: "", name: "", short_name: "", description: "", key_features: [], pain_points: [], blog_links: [],
};

export default function ProductsManager() {
  const [products, setProducts] = useState<FullProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState<FullProduct | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProduct, setNewProduct] = useState<Partial<FullProduct>>({ ...emptyProduct });
  const toast = useToast();

  useEffect(() => { loadProducts(); }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch(agentsApiUrl("settings/products"));
      if (response.ok) {
        setProducts(await response.json());
      } else {
        const basicProducts = await getProducts();
        setProducts(basicProducts.map(p => ({ key: p.key, name: p.name, short_name: p.short_name, description: p.description, key_features: [], pain_points: [], blog_links: [] })));
      }
    } catch {
      const basicProducts = await getProducts();
      setProducts(basicProducts.map(p => ({ key: p.key, name: p.name, short_name: p.short_name, description: p.description, key_features: [], pain_points: [], blog_links: [] })));
    } finally { setLoading(false); }
  };

  const handleSaveProduct = async (product: FullProduct) => {
    try {
      await fetch(agentsApiUrl(`settings/products/${product.key}`), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(product) });
      toast({ title: "Product saved!", variant: "success" });
      setEditingProduct(null);
      await loadProducts();
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    }
  };

  const handleDeleteProduct = async (productKey: string) => {
    try {
      await fetch(agentsApiUrl(`settings/products/${productKey}`), { method: "DELETE" });
      toast({ title: "Product deleted", variant: "success" });
      await loadProducts();
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    }
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.key) { toast({ title: "Name and key are required", variant: "error" }); return; }
    try {
      await fetch(agentsApiUrl("settings/products"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newProduct) });
      toast({ title: "Product added!", variant: "success" });
      setShowAddModal(false);
      setNewProduct({ ...emptyProduct });
      await loadProducts();
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map(i => <Skeleton key={i} height={180} className="rounded-[var(--radius-lg)]" />)}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[var(--text-tertiary)]">{products.length} product{products.length !== 1 ? "s" : ""}</p>
        <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)}><Plus size={14} /> Add Product</Button>
      </div>

      {products.length === 0 ? (
        <EmptyState icon={Package} title="No products yet" description="Add your first product to start outreach campaigns" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map(product => (
            <Card key={product.key} className="!p-5 flex flex-col gap-3">
              <div className="flex justify-between items-start gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-[15px] text-[var(--text-primary)]">{product.name}</h3>
                  <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{product.short_name}</p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => setEditingProduct(product)}><Pencil size={14} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDeleteProduct(product.key)} className="!text-[var(--danger)] hover:!bg-[var(--danger-light)]"><Trash2 size={14} /></Button>
                </div>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed line-clamp-2">{product.description || "No description"}</p>
              {product.key_features && product.key_features.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {product.key_features.slice(0, 4).map((f, i) => (
                    <Badge key={i} variant="info">{f.includes(":") ? f.split(":")[0] : f}</Badge>
                  ))}
                  {product.key_features.length > 4 && <span className="text-[11px] text-[var(--text-tertiary)] self-center">+{product.key_features.length - 4} more</span>}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {editingProduct && (
        <Modal open onClose={() => setEditingProduct(null)} title="Edit Product" footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setEditingProduct(null)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={() => handleSaveProduct(editingProduct)}>Save Product</Button>
          </div>
        }>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Name" value={editingProduct.name} onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })} />
              <Input label="Short Name" value={editingProduct.short_name} onChange={e => setEditingProduct({ ...editingProduct, short_name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Description</label>
              <textarea value={editingProduct.description} onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })} rows={3} className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-[13px] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Key Features (one per line)</label>
              <textarea value={editingProduct.key_features?.join("\n") || ""} onChange={e => setEditingProduct({ ...editingProduct, key_features: e.target.value.split("\n").filter(Boolean) })} rows={4} className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Pain Points (one per line)</label>
              <textarea value={editingProduct.pain_points?.join("\n") || ""} onChange={e => setEditingProduct({ ...editingProduct, pain_points: e.target.value.split("\n").filter(Boolean) })} rows={4} className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Blog Links (one per line)</label>
              <textarea value={editingProduct.blog_links?.join("\n") || ""} onChange={e => setEditingProduct({ ...editingProduct, blog_links: e.target.value.split("\n").filter(Boolean) })} rows={2} className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)]" />
            </div>
          </div>
        </Modal>
      )}

      {showAddModal && (
        <Modal open onClose={() => setShowAddModal(false)} title="Add New Product" footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleAddProduct}>Add Product</Button>
          </div>
        }>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Key (unique identifier)" placeholder="my_product" value={newProduct.key} onChange={e => setNewProduct({ ...newProduct, key: e.target.value.toLowerCase().replace(/\s+/g, "_") })} />
              <Input label="Short Name" value={newProduct.short_name} onChange={e => setNewProduct({ ...newProduct, short_name: e.target.value })} />
            </div>
            <Input label="Name" value={newProduct.name} onChange={e => setNewProduct({ ...newProduct, name: e.target.value })} />
            <div>
              <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Description</label>
              <textarea value={newProduct.description} onChange={e => setNewProduct({ ...newProduct, description: e.target.value })} rows={3} className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-[13px] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)]" />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
