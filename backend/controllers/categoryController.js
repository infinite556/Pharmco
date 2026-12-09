import { Category } from "../models/categoryModel.js";
import AppError from "../utils/appError.js";
import { catchAsync } from "../utils/catchAsync.js";

export const getAllCaregories = catchAsync(async (req, res, next) => {
  const categories = await Category.find();
  if (!categories) {
    return next(new AppError("No categories added yet", 404));
  }
  res.status(200).json({
    status: "success",
    results: categories.length,
    data: {
      categories,
    },
  });
});

export const getCategoryById = catchAsync(async (req, res, next) => {
  if (!req.params.id) {
    return next(
      new AppError("Please provide category id And make sure it is valid", 400),
    );
  }
  const category = await Category.findById(req.params.id);
  if (!category) {
    return next(new AppError("No category with that ID found", 404));
  }
  res.status(200).json({
    status: "success",
    data: {
      category,
    },
  });
});

export const createCategory = catchAsync(async (req, res, next) => {
  const { name, image } = req.body;
  if (!name) {
    return next(new AppError("Please provide name  for the category", 400));
  }
  const category = await Category.create({ name, image });
  res.status(201).json({
    status: "success",
    data: {
      category,
    },
  });
});
export const deleteCategory = catchAsync(async (req, res, next) => {
  if (!req.params.id) {
    return next(
      new AppError("Please provide category id And make sure it is valid", 400),
    );
  }
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) {
    return next(new AppError("No category with that id ", 404));
  }
  res.status(200).json({
    status: "success",
    message: "Category deleted successfully",
  });
});

export const updateCategory = catchAsync(async (req, res, next) => {
  if (!req.params.id) {
    return next(
      new AppError("Please provide category id And make sure it is valid", 400),
    );
  }
  const { name, image } = req.body;
  if (!name) {
    return next(new AppError("Please provide name  for the category", 400));
  }
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { name, image },
    {
      new: true,
      runValidators: true,
    },
  );
  if (!category) {
    return next(new AppError("No category with that id ", 404));
  }
  res.status(200).json({
    status: "success",
    data: {
      category,
    },
  });
});
