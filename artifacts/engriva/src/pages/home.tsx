import { 
  useListCategories, 
  useGetFeaturedProducts, 
  useListOffers, 
  useListReviews,
  useAddToCart 
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, ShieldCheck, Zap, Truck, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import imgPremiumArt from "@assets/Premium_art_1779295522520.jpeg";
import imgTableDecor from "@assets/Table_decor_1779295522521.jpeg";
import imgCustomiseArt from "@assets/Customise_art_1779295522522.jpeg";
import imgToys from "@assets/Toys_1779295522523.jpeg";
import imgJewellery from "@assets/Jwellry_1779295522524.jpeg";
import imgKeychain from "@assets/Keychain_1779295522524.jpeg";
import imgCeilingLights from "@assets/Ceiling_lights_1779295522525.png";
import imgWallCraft from "@assets/Wall_craft_1779295556561.png";

const CATEGORY_IMAGES: Record<string, string> = {
  "wall art": imgWallCraft,
  "wall craft": imgWallCraft,
  "ceiling lights": imgCeilingLights,
  "ceiling light": imgCeilingLights,
  "toys": imgToys,
  "toy": imgToys,
  "jewellery": imgJewellery,
  "jewelry": imgJewellery,
  "keychain": imgKeychain,
  "key chain": imgKeychain,
  "table decor": imgTableDecor,
  "table decoration": imgTableDecor,
  "premium art": imgPremiumArt,
  "customise art": imgCustomiseArt,
  "custom art": imgCustomiseArt,
  "customization": imgCustomiseArt,
};

function getCategoryImage(name: string): string {
  const key = name.toLowerCase().trim();
  for (const [k, v] of Object.entries(CATEGORY_IMAGES)) {
    if (key.includes(k) || k.includes(key)) return v;
  }
  return imgWallCraft;
}

export default function Home() {
  const { data: categories, isLoading: isLoadingCategories } = useListCategories();
  const { data: featuredProducts, isLoading: isLoadingFeatured } = useGetFeaturedProducts();
  const { data: offers, isLoading: isLoadingOffers } = useListOffers();
  const { data: reviews, isLoading: isLoadingReviews } = useListReviews();
  const addToCart = useAddToCart();
  const { toast } = useToast();

  const handleAddToCart = (productId: number, productName: string) => {
    addToCart.mutate(
      { data: { productId, quantity: 1 } },
      {
        onSuccess: () => {
          toast({
            title: "Added to cart",
            description: `${productName} was added to your cart.`,
          });
        },
      }
    );
  };

  const features = [
    {
      title: "High Quality",
      description: "Handcrafted with premium materials and utmost care.",
      icon: <ShieldCheck className="w-8 h-8 text-primary" />
    },
    {
      title: "Fast Service",
      description: "Prompt responses and quick order processing.",
      icon: <Zap className="w-8 h-8 text-primary" />
    },
    {
      title: "Secure Delivery",
      description: "Safe packaging ensuring your art arrives perfectly.",
      icon: <Truck className="w-8 h-8 text-primary" />
    }
  ];

  return (
    <div className="flex flex-col gap-24 pb-20">
      {/* Hero Section */}
      <section className="relative bg-secondary/30 pt-12 pb-24 overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23000000\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }}></div>
        <div className="container mx-auto px-4 relative z-10 flex flex-col items-center text-center">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="font-serif text-5xl md:text-7xl font-bold text-foreground max-w-4xl tracking-tight mb-6"
          >
            Precision Crafted <span className="text-primary italic">Art and Engraving</span> for your Space
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed"
          >
            Discover beautiful wall art, ceiling lights, toys, and jewellery made with passion and precision by artisans.
          </motion.p>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-4"
          >
            <Button size="lg" className="text-base h-14 px-8 rounded-full shadow-lg hover:-translate-y-1 transition-transform">
              Explore Collection
            </Button>
            <Button size="lg" variant="outline" className="text-base h-14 px-8 rounded-full bg-background/50 backdrop-blur hover:bg-background/80 transition-colors">
              Customisation
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Discover Our Crafts */}
      <section className="container mx-auto px-4">
        <div className="flex justify-between items-end mb-10">
          <h2 className="font-serif text-3xl md:text-4xl font-bold">Discover Our Crafts</h2>
          <Button variant="ghost" className="text-primary hover:text-primary/80 hidden sm:flex">View All</Button>
        </div>

        {isLoadingCategories ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-square rounded-2xl" />
                <Skeleton className="h-6 w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
            {categories?.map((cat) => (
              <motion.div
                key={cat.id}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.25 }}
                className="group cursor-pointer flex flex-col"
              >
                <div className="relative aspect-square rounded-2xl overflow-hidden bg-secondary/50 mb-4">
                  <img
                    src={getCategoryImage(cat.name)}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <span className="text-white font-serif font-semibold text-lg drop-shadow">{cat.name}</span>
                  </div>
                </div>
                {cat.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 px-1">{cat.description}</p>
                )}
              </motion.div>
            ))}
          </div>
        )}
        <div className="mt-6 flex justify-center sm:hidden">
          <Button variant="outline" className="w-full rounded-full">View All Categories</Button>
        </div>
      </section>

      {/* Featured Products */}
      <section className="container mx-auto px-4">
        <div className="flex justify-between items-end mb-10">
          <h2 className="font-serif text-3xl md:text-4xl font-bold">Featured Products</h2>
        </div>

        {isLoadingFeatured ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-square rounded-2xl" />
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-10 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
            {featuredProducts?.map((product) => (
              <div key={product.id} className="group flex flex-col" data-testid={`card-product-${product.id}`}>
                <div className="relative aspect-square rounded-2xl bg-secondary/50 mb-4 overflow-hidden">
                  {product.badge && (
                    <Badge className="absolute top-4 left-4 z-10 bg-background text-foreground hover:bg-background shadow-sm border-none">
                      {product.badge}
                    </Badge>
                  )}
                  {product.comingSoon && (
                    <Badge variant="secondary" className="absolute top-4 right-4 z-10 bg-primary text-primary-foreground border-none">
                      Coming Soon
                    </Badge>
                  )}
                  <img 
                    src={product.imageUrl} 
                    alt={product.name}
                    className="w-full h-full object-cover mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                    <Button 
                      className="w-full rounded-full shadow-lg" 
                      disabled={product.comingSoon || addToCart.isPending}
                      onClick={(e) => {
                        e.preventDefault();
                        handleAddToCart(product.id, product.name);
                      }}
                      data-testid={`button-add-cart-${product.id}`}
                    >
                      <Plus className="w-4 h-4 mr-2" /> Add to Cart
                    </Button>
                  </div>
                </div>
                <div className="flex-1 flex flex-col">
                  <h3 className="font-serif font-semibold text-lg mb-1 group-hover:text-primary transition-colors">{product.name}</h3>
                  <div className="flex items-center gap-2 mt-auto pt-2">
                    <span className="font-medium text-lg">₹{product.price}</span>
                    {product.originalPrice && (
                      <span className="text-muted-foreground line-through text-sm">₹{product.originalPrice}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-12 flex justify-center">
          <Button variant="outline" size="lg" className="rounded-full px-8">View All Products</Button>
        </div>
      </section>

      {/* Offers and Discounts */}
      <section className="bg-primary/5 py-20">
        <div className="container mx-auto px-4">
          <h2 className="font-serif text-3xl md:text-4xl font-bold mb-10 text-center">Offers and Discount</h2>
          
          {isLoadingOffers ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-3xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {offers?.map((offer) => (
                <Card key={offer.id} className="overflow-hidden border-none shadow-md rounded-3xl group">
                  <div className="relative aspect-[4/3] bg-secondary">
                    <Badge className="absolute top-4 left-4 z-10 text-sm py-1 px-3 bg-red-500 text-white hover:bg-red-600 border-none shadow-lg">
                      {offer.discountPercent}% OFF
                    </Badge>
                    <img 
                      src={offer.imageUrl} 
                      alt={offer.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-6 text-white">
                      <h3 className="font-serif text-2xl font-bold mb-2">{offer.title}</h3>
                      <p className="text-white/80 line-clamp-2">{offer.description}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, i) => (
            <div key={i} className="flex flex-col items-center text-center p-8 bg-card rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                {feature.icon}
              </div>
              <h3 className="font-serif text-xl font-bold mb-3">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section className="container mx-auto px-4">
        <h2 className="font-serif text-3xl md:text-4xl font-bold mb-10 text-center">Review and Experience</h2>
        
        {isLoadingReviews ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {reviews?.map((review) => (
              <Card key={review.id} className="rounded-3xl border-border/50 bg-secondary/20 hover:bg-secondary/40 transition-colors">
                <CardContent className="p-8">
                  <div className="flex gap-1 mb-6">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star 
                        key={i} 
                        className={`w-5 h-5 ${i < review.rating ? 'fill-primary text-primary' : 'fill-muted text-muted'}`} 
                      />
                    ))}
                  </div>
                  <p className="text-foreground/90 italic mb-8 line-clamp-4 leading-relaxed">
                    "{review.reviewText}"
                  </p>
                  <div className="flex items-center gap-4">
                    <img 
                      src={review.avatarUrl} 
                      alt={review.customerName}
                      className="w-12 h-12 rounded-full object-cover bg-background"
                    />
                    <div>
                      <h4 className="font-bold text-sm">{review.customerName}</h4>
                      <p className="text-xs text-muted-foreground">{review.city}, {review.state}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
