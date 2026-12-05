require_relative "pricing"

{ 0 => 399, 4_999 => 399, 5_000 => 0, 6_000 => 0 }.each do |subtotal, expected|
  actual = delivery_in_pence(subtotal)
  abort "FAIL: #{subtotal}p basket costs #{actual}p to deliver, expected #{expected}p" unless actual == expected
  puts "PASS: #{subtotal}p basket costs #{actual}p to deliver"
end
