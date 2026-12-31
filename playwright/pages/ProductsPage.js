const { expect } = require('@playwright/test')
const { BasePage } = require('./BasePage')
const { safeClick, safeFill, safeCheck, safeSelect } = require('../utils/safeAction')

class ProductsPage extends BasePage {
  async waitLoaded() {
    await this.heading('Products').waitFor()
    await this.byTestId('product-form-submit').waitFor()
  }

  /** Create a product from the top form; returns its numeric id. */
  async createProduct({ sku, name, description, price, stock, active = true }) {
    await safeFill(this.byTestId('product-form-sku'), sku, 'product-form-sku')
    await safeFill(this.byTestId('product-form-name'), name, 'product-form-name')
    if (description) await safeFill(this.byTestId('product-form-description'), description, 'product-form-description')
    await safeFill(this.byTestId('product-form-price'), price, 'product-form-price')
    await safeFill(this.byTestId('product-form-slot-quantity'), stock, 'product-form-slot-quantity')
    if (active) await safeCheck(this.byTestId('product-form-active'), 'product-form-active')
    await this.shot('product-form-filled')
    await safeClick(this.byTestId('product-form-submit'), 'product-form-submit')
    await expect(this.byTestId('products-notice')).toBeVisible()
    return this.idByPrefixAndText('product-row-', sku, `product row for ${sku}`)
  }

  async manage(id) {
    await safeClick(this.byTestId(`product-manage-${id}`), `product-manage-${id}`)
    await expect(this.byTestId(`product-manage-panel-${id}`)).toBeVisible()
  }

  async setStock(quantity) {
    await safeFill(this.byTestId('product-slot-value'), quantity, 'product-slot-value')
    await safeClick(this.byTestId('product-set-slot'), 'product-set-slot')
    await expect(this.byTestId('products-notice')).toBeVisible()
  }

  async restock(quantity) {
    await safeFill(this.byTestId('product-restock-value'), quantity, 'product-restock-value')
    await safeClick(this.byTestId('product-restock-submit'), 'product-restock-submit')
    await expect(this.byTestId('products-notice')).toBeVisible()
  }

  /** Triggers a window.confirm() - auto-accepted by the automatic fixture. */
  async deleteProduct(id) {
    await this.shot('before-delete-product')
    await safeClick(this.byTestId(`product-delete-${id}`), `product-delete-${id}`)
    await this.shot('after-delete-product-confirm')
    await expect(this.byTestId(`product-row-${id}`)).toHaveCount(0)
  }

  /** Change fields of the product opened with manage(). Keys: name, description, price, sku, low-stock. */
  async edit(fields) {
    for (const [field, value] of Object.entries(fields)) {
      await safeFill(this.byTestId(`product-form-${field}`), value, `product-form-${field}`)
    }
    await safeClick(this.byTestId('product-form-submit'), 'product-form-submit')
  }

  async chooseCategory(name) {
    await safeSelect(this.byTestId('product-form-category'), { label: name }, 'product-form-category')
  }

  async submitCategory(name) {
    await safeFill(this.byTestId('category-new-name'), name, 'category-new-name')
    await safeClick(this.byTestId('category-add'), 'category-add')
  }

  async addCategory(name) {
    await this.submitCategory(name)
    await expect(this.byTestId('product-form-category').locator('option', { hasText: name })).toHaveCount(1)
  }

  async renameCategory(id, name) {
    await safeFill(this.byTestId(`category-name-${id}`), name, `category-name-${id}`)
    await safeClick(this.byTestId(`category-rename-${id}`), `category-rename-${id}`)
  }

  /** The prompt is accepted by the automatic fixture. */
  async deleteCategory(id) {
    await safeClick(this.byTestId(`category-delete-${id}`), `category-delete-${id}`)
    await expect(this.byTestId(`category-row-${id}`)).toHaveCount(0)
  }

  get categoryError() {
    return this.byTestId('categories-error')
  }

  async chooseImage(buffer, name = 'photo.png') {
    await this.byTestId('product-image-file-input').setInputFiles({ name, mimeType: 'image/png', buffer })
    await expect(this.byTestId('product-image-remove-staged-0')).toBeVisible()
  }

  async saveImages() {
    await safeClick(this.byTestId('product-image-save'), 'product-image-save')
    await expect(this.byTestId('products-notice')).toContainText('Image changes saved')
  }

  get notice() {
    return this.byTestId('products-notice')
  }

  get error() {
    return this.byTestId('products-error')
  }

  get newPhoto() {
    return this.byTestId('product-image-remove-staged-0')
  }

  row(id) {
    return this.byTestId(`product-row-${id}`)
  }

  async discardImages() {
    await safeClick(this.byTestId('product-image-discard'), 'product-image-discard')
  }

  /** Takes effect after saveImages(). */
  async removeImage(imageId) {
    await safeClick(this.byTestId(`product-image-remove-${imageId}`), `product-image-remove-${imageId}`)
  }

  /** Delete without expecting the row to go: products in an order are only hidden. */
  async tryDelete(id) {
    await safeClick(this.byTestId(`product-delete-${id}`), `product-delete-${id}`)
  }
}

module.exports = { ProductsPage }
