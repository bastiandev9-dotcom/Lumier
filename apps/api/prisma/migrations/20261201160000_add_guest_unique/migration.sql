-- AlterTable
ALTER TABLE "carts" ADD CONSTRAINT "uk_guest_product" UNIQUE ("guest_token","product_id","variant_id");
