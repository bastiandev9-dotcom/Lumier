-- DropIndex
DROP INDEX "carts_guest_token_product_id_variant_id_idx";

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "stock_restored_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "password_resets" ALTER COLUMN "expires_at" SET DEFAULT now() + interval '1 hour';
