import { Controller, Post, Delete, Get, Param, UseGuards, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FavoritesService } from './favorites.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer, Favorite } from '@apartments/database';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('favorites')
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post(':listingId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add listing to favorites' })
  async addFavorite(
    @CurrentUser() user: Customer,
    @Param('listingId') listingId: string,
  ): Promise<{ message: string; favorite: Favorite }> {
    const favorite = await this.favoritesService.addFavorite(user.id, listingId);
    return {
      message: 'Listing added to favorites',
      favorite,
    };
  }

  @Delete(':listingId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove listing from favorites' })
  async removeFavorite(
    @CurrentUser() user: Customer,
    @Param('listingId') listingId: string,
  ): Promise<{ message: string }> {
    await this.favoritesService.removeFavorite(user.id, listingId);
    return {
      message: 'Listing removed from favorites',
    };
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user favorite listings' })
  async getUserFavorites(@CurrentUser() user: Customer): Promise<import('@apartments/database').Listing[]> {
    return await this.favoritesService.getUserFavorites(user.id);
  }

  @Get('check/:listingId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check if listing is favorited' })
  async isFavorited(
    @CurrentUser() user: Customer,
    @Param('listingId') listingId: string,
  ): Promise<{ isFavorited: boolean }> {
    const isFavorited = await this.favoritesService.isFavorited(user.id, listingId);
    return { isFavorited };
  }

  @Post('check-multiple')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check multiple listings favorite status (bulk)' })
  async areFavorited(
    @CurrentUser() user: Customer,
    @Body('listingIds') listingIds: string[],
  ): Promise<{ [listingId: string]: boolean }> {
    return await this.favoritesService.areFavorited(user.id, listingIds);
  }

  @Get('count/:listingId')
  @Public()
  @ApiOperation({ summary: 'Get favorite count for a listing' })
  async getFavoriteCount(@Param('listingId') listingId: string): Promise<{ count: number }> {
    const count = await this.favoritesService.getFavoriteCount(listingId);
    return { count };
  }
}
