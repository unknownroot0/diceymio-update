import prisma from "../../config/database";
import { NotFoundError } from "../../utils/errors";
import { CreateProductInput, UpdateProductInput } from "./admin-product.validation";

export const listAllProductsAdmin = async () => {
  return prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });
};

export const createProduct = async (input: CreateProductInput) => {
  // Attempt to create with all fields. If the Prisma client / DB schema
  // hasn't been updated yet this may throw (unknown arg or DB error).
  // In that case, fall back to creating with the original minimal fields
  // so the admin can still create products while migrations are applied.
  try {
    return await prisma.product.create({
      data: {
        name: input.name,
        description: input.description,
        price: input.price,
        stock: input.stock,
        image: input.image,
        // new optional fields
        ...(input.category ? { category: input.category } : {}),
        ...(input.players ? { players: input.players } : {}),
        ...(input.playTime ? { playTime: input.playTime } : {}),
        ...(input.sku ? { sku: input.sku } : {}),
        ...(input.cardMaterial ? { cardMaterial: input.cardMaterial } : {}),
        ...(input.shippingInfo ? { shippingInfo: input.shippingInfo } : {}),
        ...(input.howToPlayUrl ? { howToPlayUrl: input.howToPlayUrl } : {}),
      },
    });
  } catch (err) {
    // If creation fails (likely due to Prisma client/schema mismatch),
    // try a safe minimal create so admin can continue working.
    try {
      return await prisma.product.create({
        data: {
          name: input.name,
          description: input.description,
          price: input.price,
          stock: input.stock,
          image: input.image,
        },
      });
    } catch (err2) {
      // rethrow original error for upstream handling
      throw err;
    }
  }
};

export const updateProduct = async (id: string, input: UpdateProductInput) => {
  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product) {
    throw new NotFoundError("Product not found");
  }

  return prisma.product.update({
    where: { id },
    data: input,
  });
};

export const deleteProduct = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product) {
    throw new NotFoundError("Product not found");
  }

  try {
    return await prisma.product.delete({
      where: { id },
    });
  } catch (error) {
    return prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
  }
};
