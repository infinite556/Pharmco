import { Product } from "../models/productModel.js";
import { catchAsync } from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";

//////////////////////////////// 3ez a3mel get Only available products and Make the quantity field required in the product model and make sure it is greater than or equal to 0 wa 3ez deActive ll product   Coming soon :D
export const getAllProducts = catchAsync(async (req, res, next) => {
  // change that with pagination later and add filtering and sorting ls2 m4 dlow2ty
  const products = await Product.find().populate("brand").populate("category");
  if (!products) {
    return next(new AppError("No products added yet", 404));
  }
  res.status(200).json({
      status: "success",
      count: products.length,
    data: {
      products,
    },
  });
});

export const getProductById = catchAsync(async (req, res, next) => {
  if (!req.params.id) {
    return next(
      new AppError("Please provide product id And make sure it is valid", 400),
    );
  }
  const product = await Product.findById(req.params.id)
    .populate("brand")
    .populate("category");
  if (!product) {
    return next(new AppError("No product found with that ID", 404));
  }
  res.status(200).json({
    status: "success",
    data: {
      product,
    },
  });
});

export const createProduct = catchAsync(async (req, res, next) => {
  const { name, description, price, quantity, category, brand, image } =
    req.body;
  if (!price < 0 || !quantity < 0) {
    return next(
      new AppError(
        "Price and quantity must be greater than or equal to 0",
        400,
      ),
    );
  }
  const product = await Product.create({
    name,
    description,
    price,
    quantity,
    category,
    brand,
    image,
  });
  if (!product) {
    return next(new AppError("Product creation failed", 400));
  }
  res.status(201).json({
    status: "success",
    data: {
      product,
    },
  });
});

export const deleteProduct = catchAsync(async (req, res, next) => {
  if (!req.params.id) {
    return next(
      new AppError("Please provide product id And make sure it is valid", 400),
    );
  }
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    return next(new AppError("No product found with that ID", 404));
  }
  res.status(200).json({
    status: "success",
    message: "Product deleted successfully",
  });
});
export const updateProduct = catchAsync(async (req, res, next) => {
  if (!req.params.id) {
    return next(
      new AppError("Please provide product id And make sure it is valid", 400),
    );
  }
  const allowedFields = [
    "name",
    "description",
    "price",
    "quantity",
    "category",
    "brand",
    "image",
  ];
  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([field]) => allowedFields.includes(field)),
  );

  if (Object.keys(updates).length === 0) {
    return next(new AppError("Please provide at least one product field to update", 400));
  }

  if (
    (updates.price !== undefined && updates.price < 0) ||
    (updates.quantity !== undefined && updates.quantity < 0)
  ) {
    return next(
      new AppError(
        "Price and quantity must be greater than or equal to 0",
        400,
      ),
    );
  }
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    updates,
    {
      new: true,
      runValidators: true,
    },
  );
  if (!product) {
    return next(new AppError("No product found with that ID", 404));
  }
  res.status(200).json({
    status: "success",
    data: {
      product,
    },
  });
});
//  Get products by category and brand
export const getProductsByCategory = catchAsync(async (req, res, next) => {
  if (!req.params.categoryId) {
    return next(
      new AppError("Please provide category id And make sure it is valid", 400),
    );
  }
  const products = await Product.find({ category: req.params.categoryId });
  if (!products) {
    return next(new AppError("No products found with that category", 404));
  }
  res.status(200).json({
    status: "success",
    count: products.length,
    data: {
      products,
    },
  });
});

export const getProductsByBrand = catchAsync(async (req, res, next) => {
  if (!req.params.brandId) {
    return next(
      new AppError("Please provide brand id And make sure it is valid", 400),
    );
  }
  const products = await Product.find({ brand: req.params.brandId });
  if (!products) {
    return next(new AppError("No products found with that brand", 404));
  }
  res.status(200).json({
    status: "success",
    count: products.length,
    data: {
      products,
    },
  });
});
