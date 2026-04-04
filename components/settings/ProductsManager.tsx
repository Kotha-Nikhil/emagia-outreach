"use client";

import { useState, useEffect } from "react";
import { getProducts, type Product } from "@/lib/api/agents";

const AGENTS_API_URL = process.env.NEXT_PUBLIC_AGENTS_API_URL || "http://localhost:8000";

interface FullProduct {
  key: string;
  name: string;
  short_name: string;
  description: string;
  key_features: string[];
  pain_points: string[];
  blog_links: string[];
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 12px",
  borderRadius: 8,
  background: "var(--bg-tertiary)",
  border: "1px solid var(--border-default)",
  color: "var(--text-primary)",
  fontSize: 13,
  outline: "none",
  fontFamily: "inherit",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 12,
  fontWeight: 500,
  color: "var(--text-tertiary)",
  marginBottom: 4,
};

const btnPrimary: React.CSSProperties = {
  padding: "8px 16px",
  borderRadius: 8,
  background: "var(--accent-primary)",
  color: "#fff",
  fontSize: 13,
  fontWeight: 600,
  border: "none",
  cursor: "pointer",
  transition: "background 0.15s",
};

const btnSecondary: React.CSSProperties = {
  padding: "8px 16px",
  borderRadius: 8,
  background: "var(--bg-tertiary)",
  color: "var(--text-secondary)",
  fontSize: 13,
  fontWeight: 500,
  border: "1px solid var(--border-default)",
  cursor: "pointer",
  transition: "background 0.15s",
};

export default function ProductsManager() {
  const [products, setProducts] = useState<FullProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<FullProduct | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProduct, setNewProduct] = useState<Partial<FullProduct>>({
    key: "",
    name: "",
    short_name: "",
    description: "",
    key_features: [],
    pain_points: [],
    blog_links: [],
  });

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${AGENTS_API_URL}/api/v1/settings/products`);
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      } else {
        const basicProducts = await getProducts();
        setProducts(basicProducts.map(p => ({
          key: p.key,
          name: p.name,
          short_name: p.short_name,
          description: p.description,
          key_features: [],
          pain_points: [],
          blog_links: [],
        })));
      }
    } catch (e) {
      console.error(e);
      const basicProducts = await getProducts();
      setProducts(basicProducts.map(p => ({
        key: p.key,
        name: p.name,
        short_name: p.short_name,
        description: p.description,
        key_features: [],
        pain_points: [],
        blog_links: [],
      })));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProduct = async (product: FullProduct) => {
    try {
      await fetch(`${AGENTS_API_URL}/api/v1/settings/products/${product.key}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
      });

      setSuccess("Product saved!");
      setTimeout(() => setSuccess(null), 2000);
      setEditingProduct(null);
      await loadProducts();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleDeleteProduct = async (productKey: string) => {
    if (!confirm("Delete this product?")) return;
    try {
      await fetch(`${AGENTS_API_URL}/api/v1/settings/products/${productKey}`, {
        method: "DELETE",
      });
      setSuccess("Product deleted");
      setTimeout(() => setSuccess(null), 2000);
      await loadProducts();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.key) {
      setError("Name and key are required");
      return;
    }

    try {
      await fetch(`${AGENTS_API_URL}/api/v1/settings/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProduct),
      });

      setSuccess("Product added!");
      setTimeout(() => setSuccess(null), 2000);
      setShowAddModal(false);
      setNewProduct({
        key: "",
        name: "",
        short_name: "",
        description: "",
        key_features: [],
        pain_points: [],
        blog_links: [],
      });
      await loadProducts();
    } catch (e: any) {
      setError(e.message);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 64 }}>
        <div style={{ color: "var(--text-tertiary)", fontSize: 14 }}>Loading products...</div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
            Products
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)", margin: "4px 0 0" }}>
            Manage products for outreach campaigns
          </p>
        </div>
        <button onClick={() => setShowAddModal(true)} style={btnPrimary}>
          Add Product
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 8,
            background: "rgba(239, 68, 68, 0.08)",
            border: "1px solid rgba(239, 68, 68, 0.2)",
            color: "var(--danger)",
            fontSize: 13,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          {error}
          <button
            onClick={() => setError(null)}
            style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: 16 }}
          >
            x
          </button>
        </div>
      )}
      {success && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 8,
            background: "rgba(16, 185, 129, 0.08)",
            border: "1px solid rgba(16, 185, 129, 0.2)",
            color: "var(--success)",
            fontSize: 13,
          }}
        >
          {success}
        </div>
      )}

      {products.length === 0 ? (
        <div
          style={{
            padding: 64,
            textAlign: "center",
            borderRadius: 12,
            border: "1px solid var(--border-subtle)",
            background: "var(--bg-secondary)",
          }}
        >
          <svg width="40" height="40" viewBox="0 0 18 18" fill="none" stroke="var(--text-tertiary)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ margin: "0 auto 16px", display: "block", opacity: 0.5 }}>
            <path d="M2 5l7-4 7 4v8l-7 4-7-4V5z" />
            <path d="M2 5l7 4 7-4" />
            <line x1="9" y1="9" x2="9" y2="17" />
          </svg>
          <div style={{ fontWeight: 600, color: "var(--text-secondary)", fontSize: 14 }}>No products yet</div>
          <div style={{ color: "var(--text-tertiary)", fontSize: 13, marginTop: 4 }}>
            Add your first product to start outreach campaigns
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
          {products.map((product) => (
            <div
              key={product.key}
              style={{
                padding: 20,
                borderRadius: 12,
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-subtle)",
                transition: "border-color 0.15s",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 15, color: "var(--text-primary)" }}>
                    {product.name}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 2 }}>
                    {product.short_name}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                  <button
                    onClick={() => setEditingProduct(product)}
                    style={{ ...btnSecondary, padding: "5px 10px", fontSize: 12 }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteProduct(product.key)}
                    style={{
                      padding: "5px 10px",
                      borderRadius: 6,
                      background: "rgba(239, 68, 68, 0.1)",
                      color: "var(--danger)",
                      fontSize: 12,
                      fontWeight: 500,
                      border: "1px solid rgba(239, 68, 68, 0.2)",
                      cursor: "pointer",
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div
                style={{
                  fontSize: 13,
                  color: "var(--text-secondary)",
                  lineHeight: 1.5,
                  overflow: "hidden",
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                }}
              >
                {product.description || "No description"}
              </div>

              {product.key_features && product.key_features.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {product.key_features.slice(0, 4).map((f, i) => (
                    <span
                      key={i}
                      style={{
                        padding: "3px 8px",
                        fontSize: 11,
                        fontWeight: 500,
                        borderRadius: 4,
                        background: "var(--accent-subtle)",
                        color: "var(--accent-primary)",
                        border: "1px solid rgba(59, 130, 246, 0.15)",
                      }}
                    >
                      {f.includes(":") ? f.split(":")[0] : f}
                    </span>
                  ))}
                  {product.key_features.length > 4 && (
                    <span style={{ fontSize: 11, color: "var(--text-tertiary)", padding: "3px 0" }}>
                      +{product.key_features.length - 4} more
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {editingProduct && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "var(--bg-secondary)",
              borderRadius: 12,
              border: "1px solid var(--border-subtle)",
              padding: 24,
              maxWidth: 640,
              width: "100%",
              maxHeight: "80vh",
              overflowY: "auto",
            }}
          >
            <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 20px" }}>
              Edit Product
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={labelStyle}>Name</label>
                  <input
                    value={editingProduct.name}
                    onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Short Name</label>
                  <input
                    value={editingProduct.short_name}
                    onChange={e => setEditingProduct({ ...editingProduct, short_name: e.target.value })}
                    style={inputStyle}
                  />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Description</label>
                <textarea
                  value={editingProduct.description}
                  onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  rows={3}
                  style={{ ...inputStyle, resize: "none" }}
                />
              </div>
              <div>
                <label style={labelStyle}>Key Features (one per line)</label>
                <textarea
                  value={editingProduct.key_features?.join("\n") || ""}
                  onChange={e => setEditingProduct({ ...editingProduct, key_features: e.target.value.split("\n").filter(Boolean) })}
                  rows={4}
                  style={{ ...inputStyle, resize: "none", fontFamily: "var(--font-mono)", fontSize: 12 }}
                />
              </div>
              <div>
                <label style={labelStyle}>Pain Points (one per line)</label>
                <textarea
                  value={editingProduct.pain_points?.join("\n") || ""}
                  onChange={e => setEditingProduct({ ...editingProduct, pain_points: e.target.value.split("\n").filter(Boolean) })}
                  rows={4}
                  style={{ ...inputStyle, resize: "none", fontFamily: "var(--font-mono)", fontSize: 12 }}
                />
              </div>
              <div>
                <label style={labelStyle}>Blog Links (one per line)</label>
                <textarea
                  value={editingProduct.blog_links?.join("\n") || ""}
                  onChange={e => setEditingProduct({ ...editingProduct, blog_links: e.target.value.split("\n").filter(Boolean) })}
                  rows={2}
                  style={{ ...inputStyle, resize: "none", fontFamily: "var(--font-mono)", fontSize: 12 }}
                />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24 }}>
              <button onClick={() => setEditingProduct(null)} style={btnSecondary}>Cancel</button>
              <button onClick={() => handleSaveProduct(editingProduct)} style={btnPrimary}>Save Product</button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "var(--bg-secondary)",
              borderRadius: 12,
              border: "1px solid var(--border-subtle)",
              padding: 24,
              maxWidth: 640,
              width: "100%",
              maxHeight: "80vh",
              overflowY: "auto",
            }}
          >
            <h3 style={{ fontSize: 18, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 20px" }}>
              Add New Product
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={labelStyle}>Key (unique identifier)</label>
                  <input
                    value={newProduct.key}
                    onChange={e => setNewProduct({ ...newProduct, key: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
                    style={inputStyle}
                    placeholder="my_product"
                  />
                </div>
                <div>
                  <label style={labelStyle}>Short Name</label>
                  <input
                    value={newProduct.short_name}
                    onChange={e => setNewProduct({ ...newProduct, short_name: e.target.value })}
                    style={inputStyle}
                  />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Name</label>
                <input
                  value={newProduct.name}
                  onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Description</label>
                <textarea
                  value={newProduct.description}
                  onChange={e => setNewProduct({ ...newProduct, description: e.target.value })}
                  rows={3}
                  style={{ ...inputStyle, resize: "none" }}
                />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24 }}>
              <button onClick={() => setShowAddModal(false)} style={btnSecondary}>Cancel</button>
              <button onClick={handleAddProduct} style={btnPrimary}>Add Product</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
