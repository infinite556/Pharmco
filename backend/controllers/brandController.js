import { Brand } from "../models/brandModel.js";
import AppError from "../utils/appError.js";
import { catchAsync } from "../utils/catchAsync.js";

export const getAllBrands = catchAsync(async (req, res, next) => {
  const brands = await Brand.find();
  if (!brands) {
    return next(new AppError("No brands added yet", 404));
  }
  res.status(200).json({
    status: "success",
    results: brands.length,
    data: {
      brands,
    },
  });
});

export const getBrandById = catchAsync(async (req, res, next) => {
  if (!req.params.id) {
    return next(
      new AppError("Please provide brand id And make sure it is valid", 400),
    );
  }
  const brand = await Brand.findById(req.params.id);
  if (!brand) {
    return next(new AppError("Brand not found", 404));
  }
  res.status(200).json({
    status: "success",
    data: {
      brand,
    },
  });
});

export const createBrand = catchAsync(async (req, res, next) => {
  const { name, image } = req.body;
  if (!name) {
    return next(new AppError("Please provide name  for the brand", 400));
  }
  const brand = await Brand.create({ name, image });
  res.status(201).json({
    status: "success",
    data: {
      brand,
    },
  });
});

export const deleteBrand = catchAsync(async (req, res, next) => {
  if (!req.params.id) {
    return next(
      new AppError("Please provide brand id And make sure it is valid", 400),
    );
  }
  const brand = await Brand.findByIdAndDelete(req.params.id);
  if (!brand) {
    return next(new AppError("Brand not found", 404));
  }
  res.status(200).json({
    status: "success",
    message: "Brand deleted successfully",
  });
});

export const updateBrand = catchAsync(async (req, res, next) => {
  if (!req.params.id) {
    return next(
      new AppError("Please provide brand id And make sure it is valid", 400),
    );
  }
  const { name, image } = req.body;
  const brand = await Brand.findByIdAndUpdate(
    req.params.id,
    { name, image },
    { new: true, runValidators: true },
  );
  if (!brand) {
    return next(new AppError("Brand not found", 404));
  }
  res.status(200).json({
    status: "success",
    message: "Brand updated successfully",
    data: {
      brand,
    },
  });
});
