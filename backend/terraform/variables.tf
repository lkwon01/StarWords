variable "project_name" {
  description = "Project name for tagging resources"
  type        = string
}
variable "environment" {
  description = "Deployment environment (e.g., dev, staging, prod)"
  type        = string
}
variable "aws_region" {
  description = "The AWS region to deploy resources in"
  type        = string
  default     = "us-east-1"
}


variable "progress_cognito_issuer" {
  description = "Reviewed Cognito user-pool issuer URL for the target environment."
  type        = string
  validation {
    condition     = can(regex("^https://cognito-idp\\.[a-z0-9-]+\\.amazonaws\\.com/[a-zA-Z0-9_-]+$", var.progress_cognito_issuer))
    error_message = "Use the Cognito user-pool HTTPS issuer URL."
  }
}

variable "progress_cognito_client_id" {
  description = "Cognito app client allowed to access progress; no client secret."
  type        = string
}

variable "progress_allowed_origins" {
  description = "Exact HTTPS frontend origins allowed for this environment."
  type        = list(string)
  validation {
    condition     = length(var.progress_allowed_origins) > 0 && alltrue([for origin in var.progress_allowed_origins : can(regex("^https://[^/]+$", origin))])
    error_message = "Provide at least one exact HTTPS origin without a trailing slash."
  }
}
